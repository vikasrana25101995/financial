import { NextResponse } from 'next/server';
import { parseTransactionMessage } from '@/lib/transaction-parser';
import { db, q } from '@/lib/supabase-server';
import { getAuthenticatedUserId } from '@/lib/auth-actions';
import { takeAiQuota } from '@/lib/ai-limits';

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const save = searchParams.get('save') === 'true';

    const body = await request.json();
    const { message, secret, image } = body;
    let userId = await getAuthenticatedUserId();
    const configSecret = process.env.SMS_WEBHOOK_SECRET;
    const fromWebhook = !userId && !!configSecret && secret === configSecret;

    if (image !== undefined) {
      // Image parsing spends OpenAI credits: signed-in users only, within their monthly limit; no webhook save path.
      if (!userId) {
        return NextResponse.json({ success: false, error: 'Sign in to scan receipts' }, { status: 401 });
      }
      if (typeof image !== 'string' || !image.startsWith('data:image/') || image.length > 6_000_000) {
        return NextResponse.json({ success: false, error: 'Image must be a picture under 4 MB' }, { status: 400 });
      }
      const quota = await takeAiQuota(userId, 'snapshot');
      if (!quota.ok) return NextResponse.json({ success: false, error: quota.message }, { status: 429 });
      const items = await parseTransactionMessage(typeof message === 'string' ? message : '(see attached image)', image);
      return NextResponse.json({ success: true, saved: false, data: items });
    }

    if (!message || typeof message !== 'string') {
      return NextResponse.json({ success: false, error: 'Missing or invalid "message" in request body' }, { status: 400 });
    }

    // 1. Parse the transaction message using our utility
    // OpenAI for signed-in users within their monthly limit and for the owner's SMS webhook;
    // everyone else (signed out, or over the limit) gets the free built-in reader.
    const ai = fromWebhook || (!!userId && (await takeAiQuota(userId, 'text')).ok);
    // Text keeps its single-object response (webhook/mobile callers rely on it).
    const [parsed] = await parseTransactionMessage(message, undefined, ai);

    // 2. If save option is requested, verify authentication and insert into database
    if (save) {
      // Webhook validation (e.g. from mobile app background sync)
      if (!userId) {
        if (!configSecret) {
          return NextResponse.json({
            success: false,
            error: 'Webhook configuration secret is not set on the server. Unable to save background SMS.'
          }, { status: 500 });
        }

        if (!secret || secret !== configSecret) {
          return NextResponse.json({ success: false, error: 'Unauthorized: Webhook secret is invalid or missing' }, { status: 401 });
        }

        // For programmatic access, associate the transaction with the primary/first user in the system
        const { data: firstPage } = await db.auth.admin.listUsers({ page: 1, perPage: 1 });
        const firstUser = firstPage?.users[0];
        if (firstUser) {
          userId = firstUser.id;
        } else {
          userId = '00000000-0000-0000-0000-000000000000'; // fallback mock UUID
        }
      }

      // Insert transaction into database
      if (parsed.type === 'expense') {
        const row = await q(
          db.from('expenses')
            .insert({
              user_id: userId,
              name: parsed.name,
              amount: parsed.amount,
              category: parsed.category,
              date: parsed.date,
              payment_method: parsed.payment_method,
              merchant: parsed.merchant,
              notes: parsed.notes,
              is_recurring: false,
            })
            .select('id')
            .single()
        );
        return NextResponse.json({ success: true, saved: true, type: 'expense', id: row!.id, data: parsed });
      } else {
        const row = await q(
          db.from('income')
            .insert({
              user_id: userId,
              title: parsed.name,
              amount: parsed.amount,
              category: parsed.category,
              date: parsed.date,
              notes: parsed.notes,
              payment_method: parsed.payment_method,
            })
            .select('id')
            .single()
        );
        return NextResponse.json({ success: true, saved: true, type: 'income', id: row!.id, data: parsed });
      }
    }

    // Default: Just return parsed structured data without saving
    return NextResponse.json({ success: true, saved: false, data: parsed });
  } catch (error: any) {
    console.error('API parse-transaction error:', error);
    return NextResponse.json({ success: false, error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
