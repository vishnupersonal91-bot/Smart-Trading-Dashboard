-- Run this entire file in Supabase Dashboard -> SQL Editor.
-- The app uses Supabase Auth's built-in auth.users table.

create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null check (char_length(symbol) between 1 and 20),
  trade_type text not null check (trade_type in ('LONG', 'SHORT')),
  quantity numeric(18,4) not null check (quantity > 0),
  entry_price numeric(18,4) not null check (entry_price > 0),
  exit_price numeric(18,4) null check (exit_price is null or exit_price > 0),
  fees numeric(18,4) not null default 0 check (fees >= 0),
  status text not null default 'OPEN' check (status in ('OPEN', 'CLOSED')),
  created_at timestamptz not null default now(),
  closed_at timestamptz null,
  constraint valid_trade_status check (
    (status = 'OPEN' and exit_price is null and closed_at is null)
    or
    (status = 'CLOSED' and exit_price is not null and closed_at is not null)
  )
);

create index if not exists trades_user_created_idx
  on public.trades (user_id, created_at desc);

alter table public.trades enable row level security;

drop policy if exists "Users can read own trades" on public.trades;
create policy "Users can read own trades"
on public.trades for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own trades" on public.trades;
create policy "Users can insert own trades"
on public.trades for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own trades" on public.trades;
create policy "Users can update own trades"
on public.trades for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own trades" on public.trades;
create policy "Users can delete own trades"
on public.trades for delete
to authenticated
using ((select auth.uid()) = user_id);

-- Optional: after testing, enable email confirmation in
-- Supabase Dashboard -> Authentication -> Providers -> Email.
