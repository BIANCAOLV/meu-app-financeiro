create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz default now()
);

create table if not exists public.transactions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  description text not null,
  amount numeric(14,2) not null default 0,
  category text,
  bank text,
  "paymentMethod" text,
  "isThirdParty" boolean not null default false,
  date date not null,
  notes text,
  "isFixed" boolean not null default false,
  "isPaid" boolean not null default false,
  "seriesId" text,
  "repeatCount" integer default 1,
  created_at timestamptz default now()
);

create table if not exists public.goals (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  "targetAmount" numeric(14,2) not null default 0,
  "targetDate" date not null,
  notes text,
  created_at timestamptz default now()
);

create table if not exists public.investments (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  operation text not null check (operation in ('aporte', 'resgate')),
  description text not null,
  amount numeric(14,2) not null default 0,
  category text,
  date date not null,
  notes text,
  "goalId" text references public.goals(id) on delete set null,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.transactions enable row level security;
alter table public.goals enable row level security;
alter table public.investments enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions for select using (auth.uid() = user_id);
drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions for insert with check (auth.uid() = user_id);
drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions for update using (auth.uid() = user_id);
drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions for delete using (auth.uid() = user_id);

drop policy if exists "goals_select_own" on public.goals;
create policy "goals_select_own" on public.goals for select using (auth.uid() = user_id);
drop policy if exists "goals_insert_own" on public.goals;
create policy "goals_insert_own" on public.goals for insert with check (auth.uid() = user_id);
drop policy if exists "goals_update_own" on public.goals;
create policy "goals_update_own" on public.goals for update using (auth.uid() = user_id);
drop policy if exists "goals_delete_own" on public.goals;
create policy "goals_delete_own" on public.goals for delete using (auth.uid() = user_id);

drop policy if exists "investments_select_own" on public.investments;
create policy "investments_select_own" on public.investments for select using (auth.uid() = user_id);
drop policy if exists "investments_insert_own" on public.investments;
create policy "investments_insert_own" on public.investments for insert with check (auth.uid() = user_id);
drop policy if exists "investments_update_own" on public.investments;
create policy "investments_update_own" on public.investments for update using (auth.uid() = user_id);
drop policy if exists "investments_delete_own" on public.investments;
create policy "investments_delete_own" on public.investments for delete using (auth.uid() = user_id);
