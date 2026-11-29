'use server';

import crypto from 'crypto';
import { cookies } from 'next/headers';
import { db, q, authClient } from './supabase-server';

const SESSION_SECRET = process.env.SESSION_SECRET || 'a-very-long-fallback-secret-key-1234567890';

// Accounts and passwords live in Supabase Auth (auth.users); the app keeps its own signed session cookie.

// Session Token Helpers
function createSessionToken(userId: string): string {
  const expires = Date.now() + 30 * 24 * 60 * 60 * 1000; // 30 days
  const data = `${userId}.${expires}`;
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('hex');
  return `${data}.${signature}`;
}

export async function verifySessionToken(token: string): Promise<string | null> {
  try {
    const [userId, expiresStr, signature] = token.split('.');
    if (!userId || !expiresStr || !signature) return null;

    const expires = parseInt(expiresStr, 10);
    if (Date.now() > expires) return null; // Expired

    const data = `${userId}.${expiresStr}`;
    const expectedSignature = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('hex');

    if (signature === expectedSignature) {
      return userId;
    }
  } catch {}
  return null;
}

export async function getAuthenticatedUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session');
  if (!sessionCookie?.value) return null;
  return verifySessionToken(sessionCookie.value);
}

// Exported Server Actions

export async function getSessionUser() {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return null;

    const [{ data: authUser }, row] = await Promise.all([
      db.auth.admin.getUserById(userId),
      q(db.from('profiles').select('full_name, avatar_url, currency, plan').eq('id', userId).maybeSingle()),
    ]);
    const user = authUser?.user;
    if (!user || !row) return null;

    return {
      id: user.id,
      email: user.email ?? '',
      fullName: row.full_name,
      avatarUrl: row.avatar_url,
      currency: row.currency,
      plan: row.plan || 'Basic',
    };
  } catch (error) {
    console.error('Error in getSessionUser:', error);
    return null;
  }
}

export async function signUpAction(email: string, password?: string, fullName?: string) {
  try {
    if (!password) {
      return { success: false, message: 'Password is required' };
    }
    const name = fullName || 'New User';
    const emailLower = email.toLowerCase().trim();

    // Create the Supabase Auth user (pre-confirmed: the app has no email-verification step)
    const { data: created, error: createError } = await db.auth.admin.createUser({
      email: emailLower,
      password,
      email_confirm: true,
      user_metadata: { full_name: name },
    });
    if (createError || !created.user) {
      const exists = createError?.code === 'email_exists' || /already/i.test(createError?.message || '');
      return { success: false, message: exists ? 'An account with this email already exists' : createError?.message || 'Failed to sign up' };
    }
    const userId = created.user.id;

    // Insert profile
    const avatarUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`;
    try {
      await q(db.from('profiles').insert({ id: userId, full_name: name, avatar_url: avatarUrl, currency: 'INR' }));
    } catch (profileError) {
      // Don't leave an Auth user without a profile: the email would be taken but the account unusable.
      await db.auth.admin.deleteUser(userId);
      throw profileError;
    }

    // Create session cookie
    const token = createSessionToken(userId);
    const cookieStore = await cookies();
    cookieStore.set('session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: '/',
    });

    return {
      success: true,
      message: 'Account created successfully!',
      user: {
        id: userId,
        email: emailLower,
        fullName: name,
        avatarUrl,
      },
    };
  } catch (error: any) {
    console.error('Signup error:', error);
    return { success: false, message: error.message || 'Failed to sign up' };
  }
}

export async function loginAction(email: string, password?: string) {
  try {
    const emailLower = email.toLowerCase().trim();

    if (!password) {
      return { success: false, message: 'Password is required' };
    }

    const { data: signIn, error: signInError } = await authClient().auth.signInWithPassword({ email: emailLower, password });
    if (signInError || !signIn.user) {
      return { success: false, message: 'Invalid email or password' };
    }
    const userId = signIn.user.id;

    // Get profile
    const profile = (await q(
      db.from('profiles').select('full_name, avatar_url, currency').eq('id', userId).maybeSingle()
    )) || { full_name: '', avatar_url: '' };

    // Create session cookie
    const token = createSessionToken(userId);
    const cookieStore = await cookies();
    cookieStore.set('session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: '/',
    });

    return {
      success: true,
      message: 'Logged in successfully!',
      user: {
        id: userId,
        email: emailLower,
        fullName: profile.full_name || 'User',
        avatarUrl: profile.avatar_url || '',
      },
    };
  } catch (error: any) {
    console.error('Login error:', error);
    return { success: false, message: error.message || 'Failed to log in' };
  }
}

export async function logoutAction() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete('session');
    return { success: true, message: 'Logged out successfully' };
  } catch (error: any) {
    console.error('Logout error:', error);
    return { success: false, message: error.message || 'Failed to log out' };
  }
}

export async function updatePasswordAction(password: string) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return { success: false, message: 'Not authenticated' };
    }

    const { error } = await db.auth.admin.updateUserById(userId, { password });
    if (error) throw new Error(error.message);

    return { success: true, message: 'Password updated successfully!' };
  } catch (error: any) {
    console.error('Update password error:', error);
    return { success: false, message: error.message || 'Failed to update password' };
  }
}
