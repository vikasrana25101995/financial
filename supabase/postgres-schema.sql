-- Schema for the Personal Finance app on Supabase. Safe to re-run in the SQL Editor.

-- 0. Users live in Supabase Auth (auth.users). Profiles share the auth user's id.

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    currency TEXT DEFAULT 'INR' NOT NULL
);

-- 2. Income Table
CREATE TABLE IF NOT EXISTS public.income (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    category TEXT NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    payment_method TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 3. Expenses Table
CREATE TABLE IF NOT EXISTS public.expenses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    category TEXT NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method TEXT NOT NULL,
    merchant TEXT,
    notes TEXT,
    receipt_url TEXT,
    tags TEXT[],
    is_recurring BOOLEAN DEFAULT FALSE NOT NULL,
    recurring_interval TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 4. EMIs Table
CREATE TABLE IF NOT EXISTS public.emis (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    loan_name TEXT NOT NULL,
    bank TEXT NOT NULL,
    principal_amount NUMERIC(12,2) NOT NULL CHECK (principal_amount >= 0),
    interest_rate NUMERIC(5,2) NOT NULL CHECK (interest_rate >= 0),
    monthly_emi NUMERIC(12,2) NOT NULL CHECK (monthly_emi >= 0),
    remaining_balance NUMERIC(12,2) NOT NULL CHECK (remaining_balance >= 0),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    due_date INT NOT NULL CHECK (due_date >= 1 AND due_date <= 31),
    auto_reminder BOOLEAN DEFAULT TRUE NOT NULL,
    status TEXT DEFAULT 'Active' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 5. Subscriptions Table
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    service_name TEXT NOT NULL,
    monthly_cost NUMERIC(12,2) NOT NULL CHECK (monthly_cost >= 0),
    billing_cycle TEXT DEFAULT 'Monthly' NOT NULL,
    renewal_date DATE NOT NULL,
    auto_renew BOOLEAN DEFAULT TRUE NOT NULL,
    category TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 6. Budgets Table
CREATE TABLE IF NOT EXISTS public.budgets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    category TEXT NOT NULL,
    monthly_limit NUMERIC(12,2) NOT NULL CHECK (monthly_limit >= 0),
    alert_threshold INT DEFAULT 80 NOT NULL CHECK (alert_threshold >= 1 AND alert_threshold <= 100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(user_id, category)
);

-- 7. Savings Goals Table
CREATE TABLE IF NOT EXISTS public.savings_goals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    target_amount NUMERIC(12,2) NOT NULL CHECK (target_amount >= 0),
    current_saved NUMERIC(12,2) DEFAULT 0.00 NOT NULL CHECK (current_saved >= 0),
    target_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 7b. Savings Contributions Table
CREATE TABLE IF NOT EXISTS public.savings_contributions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    goal_id UUID REFERENCES public.savings_goals(id) ON DELETE CASCADE NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    source TEXT NOT NULL,
    date DATE DEFAULT CURRENT_DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 8. Investments Table
CREATE TABLE IF NOT EXISTS public.investments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    invested_amount NUMERIC(12,2) NOT NULL CHECK (invested_amount >= 0),
    current_value NUMERIC(12,2) NOT NULL CHECK (current_value >= 0),
    purchase_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 9. Debts Table
CREATE TABLE IF NOT EXISTS public.debts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    total_amount NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    interest_rate NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (interest_rate >= 0),
    monthly_payment NUMERIC(12,2) NOT NULL CHECK (monthly_payment >= 0),
    remaining_amount NUMERIC(12,2) NOT NULL CHECK (remaining_amount >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- 10. Bills Table
CREATE TABLE IF NOT EXISTS public.bills (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
    due_date DATE NOT NULL,
    status TEXT DEFAULT 'Unpaid' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Columns and tables the app used to create at runtime (supabase-js can't run DDL)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'Basic' NOT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE NOT NULL;
-- Stripe Customer id; only the server (billing actions, webhook) writes it and profiles.plan.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT UNIQUE;
-- Latest Razorpay subscription (sub_...); the webhook finds the user through it.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS razorpay_subscription_id TEXT UNIQUE;

CREATE TABLE IF NOT EXISTS public.allocations (
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
    essentials_pct INT DEFAULT 50 CHECK (essentials_pct >= 0 AND essentials_pct <= 100),
    wants_pct INT DEFAULT 30 CHECK (wants_pct >= 0 AND wants_pct <= 100),
    savings_pct INT DEFAULT 20 CHECK (savings_pct >= 0 AND savings_pct <= 100)
);

CREATE TABLE IF NOT EXISTS public.future_purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    expected_amount NUMERIC NOT NULL,
    target_date DATE NOT NULL,
    category TEXT DEFAULT 'General',
    priority TEXT DEFAULT 'Medium',
    notes TEXT DEFAULT '',
    is_purchased BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.financial_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    plan_data JSONB NOT NULL,
    ai_summary TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    category TEXT DEFAULT 'General',
    message TEXT NOT NULL,
    would_pay BOOLEAN DEFAULT FALSE,
    feature_request TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Monthly AI usage per user and kind (snapshot, voice, text, insights). Limits live in src/lib/ai-limits.ts.
CREATE TABLE IF NOT EXISTS public.ai_usage (
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    month TEXT NOT NULL, -- YYYY-MM, UTC
    kind TEXT NOT NULL,
    count INT DEFAULT 0 NOT NULL,
    PRIMARY KEY (user_id, month, kind)
);

-- Counts one use and returns true, or returns NULL (no row) when the month's limit is used up.
-- One statement, so parallel requests can't go over the limit.
CREATE OR REPLACE FUNCTION public.use_ai_quota(p_user UUID, p_kind TEXT, p_limit INT)
RETURNS BOOLEAN LANGUAGE sql AS $$
  INSERT INTO public.ai_usage AS u (user_id, month, kind, count)
  VALUES (p_user, to_char(NOW() AT TIME ZONE 'utc', 'YYYY-MM'), p_kind, 1)
  ON CONFLICT (user_id, month, kind) DO UPDATE SET count = u.count + 1 WHERE u.count < p_limit
  RETURNING TRUE;
$$;
-- Functions are executable by PUBLIC by default: only the server may count usage.
REVOKE EXECUTE ON FUNCTION public.use_ai_quota(UUID, TEXT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.use_ai_quota(UUID, TEXT, INT) TO service_role;

-- Supabase: the app talks to these tables only from the server with the service_role key.
-- Lock the public schema away from the anon/authenticated API roles (incl. tables added later),
-- so the public anon key can't read users/expenses. No-op on plain Postgres where these roles don't exist.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
    REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;
    ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
    ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
    ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
  END IF;
END $$;

-- The server uses the service_role key: give it explicit access (newer projects don't grant it automatically).
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;

-- Make the Data API pick up the new tables right away.
NOTIFY pgrst, 'reload schema';

-- Lock every table to the server. The app only reads/writes with the service_role key (which
-- bypasses RLS); with RLS on and no policies, the public anon/publishable key can't touch data,
-- e.g. can't set its own profiles.plan without paying.
DO $$
DECLARE t TEXT;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
