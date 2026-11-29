import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Server-only Supabase client. Uses the service_role key, which bypasses RLS:
// never import this from a 'use client' file. Every query must filter by the signed-in user's id itself.
// Env is read on first use, not at import: `next build` imports every route to collect page data,
// and the build host may not have the secrets.
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
function make() {
  const url = process.env.DATABASE_URL?.startsWith('https://')
    ? process.env.DATABASE_URL
    : process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Set DATABASE_URL (https://<ref>.supabase.co) and SUPABASE_SERVICE_ROLE_KEY in .env');
  }
  return createClient(url, serviceKey, opts);
}

let client: SupabaseClient | undefined;
export const db = new Proxy({} as SupabaseClient, {
  get: (_, prop) => {
    const c = (client ??= make());
    const v = Reflect.get(c, prop);
    return typeof v === 'function' ? v.bind(c) : v;
  },
});

// Fresh client for password sign-in. Never call auth.signInWithPassword on `db`: the signed-in
// session would replace the service_role key for every later query on that shared client.
export const authClient = make;

// Unwrap a Supabase response: return data, throw on error.
export async function q<T>(req: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await req;
  if (error) throw new Error(error.message);
  return data;
}
