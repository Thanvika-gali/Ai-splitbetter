-- SplitBetter Supabase Database Schema
-- Run this in your Supabase SQL Editor to configure tables, triggers, and RLS policies.

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- =========================================================================
-- 1. Tables Creation
-- =========================================================================

-- USERS TABLE
create table public.users (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  email text not null unique,
  expense_id text not null unique,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- FRIENDSHIPS TABLE
create table public.friendships (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  friend_id uuid references public.users(id) on delete cascade not null,
  status text not null check (status in ('pending', 'accepted')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, friend_id)
);

-- GROUPS TABLE
create table public.groups (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- GROUP MEMBERS TABLE
create table public.group_members (
  id uuid default gen_random_uuid() primary key,
  group_id uuid references public.groups(id) on delete cascade not null,
  user_id uuid references public.users(id) on delete cascade not null,
  joined_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (group_id, user_id)
);

-- EXPENSES TABLE
create table public.expenses (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  amount numeric(12,2) not null check (amount > 0),
  paid_by uuid references public.users(id) on delete set null not null,
  group_id uuid references public.groups(id) on delete cascade,
  split_method text not null check (split_method in ('equal', 'percentage', 'exact')),
  receipt_url text,
  notes text,
  date date not null default current_date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- EXPENSE SPLITS TABLE
create table public.expense_splits (
  id uuid default gen_random_uuid() primary key,
  expense_id uuid references public.expenses(id) on delete cascade not null,
  user_id uuid references public.users(id) on delete cascade not null,
  share numeric(12,2) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- SETTLEMENTS TABLE
create table public.settlements (
  id uuid default gen_random_uuid() primary key,
  group_id uuid references public.groups(id) on delete cascade,
  payer_id uuid references public.users(id) on delete cascade not null,
  payee_id uuid references public.users(id) on delete cascade not null,
  amount numeric(12,2) not null check (amount > 0),
  payment_method text not null check (payment_method in ('cash', 'upi', 'bank_transfer')),
  notes text,
  date date not null default current_date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ACTIVITIES TABLE (For unified feed)
create table public.activities (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  group_id uuid references public.groups(id) on delete cascade,
  type text not null check (type in ('expense_added', 'settlement_completed', 'receipt_uploaded', 'group_joined')),
  entity_id uuid not null,
  description text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- =========================================================================
-- 2. Indexes for Performance Optimization
-- =========================================================================
create index idx_users_expense_id on public.users(expense_id);
create index idx_friendships_users on public.friendships(user_id, friend_id);
create index idx_group_members_group on public.group_members(group_id);
create index idx_group_members_user on public.group_members(user_id);
create index idx_expenses_group on public.expenses(group_id);
create index idx_expense_splits_expense on public.expense_splits(expense_id);
create index idx_expense_splits_user on public.expense_splits(user_id);
create index idx_settlements_group on public.settlements(group_id);
create index idx_activities_user on public.activities(user_id);

-- =========================================================================
-- 3. Row Level Security (RLS) Configuration
-- =========================================================================

-- Enable RLS on all tables
alter table public.users enable row level security;
alter table public.friendships enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;
alter table public.settlements enable row level security;
alter table public.activities enable row level security;

-- SECURITY DEFINER HELPER (Bypasses RLS recursion check)
create or replace function public.check_is_group_member(group_id uuid, user_id uuid)
returns boolean security definer as $$
begin
  return exists (
    select 1 from public.group_members
    where group_members.group_id = $1 and group_members.user_id = $2
  );
end;
$$ language plpgsql;

-- USERS POLICIES
create policy "Allow read access to all users" on public.users
  for select using (true);

create policy "Allow users to update own record" on public.users
  for update using (auth.uid() = id);

-- FRIENDSHIPS POLICIES
create policy "Users can view friendships they are part of" on public.friendships
  for select using (auth.uid() = user_id or auth.uid() = friend_id);

create policy "Users can initiate friendship requests" on public.friendships
  for insert with check (auth.uid() = user_id);

create policy "Users can accept/decline friendships they belong to" on public.friendships
  for update using (auth.uid() = user_id or auth.uid() = friend_id);

create policy "Users can remove friendships they belong to" on public.friendships
  for delete using (auth.uid() = user_id or auth.uid() = friend_id);

-- GROUPS POLICIES
create policy "Group members can view their groups" on public.groups
  for select using (public.check_is_group_member(groups.id, auth.uid()));

create policy "Users can create groups" on public.groups
  for insert with check (auth.uid() = created_by);

create policy "Group creators can update groups" on public.groups
  for update using (auth.uid() = created_by);

create policy "Group creators can delete groups" on public.groups
  for delete using (auth.uid() = created_by);

-- GROUP MEMBERS POLICIES
create policy "Members can view membership lists" on public.group_members
  for select using (public.check_is_group_member(group_members.group_id, auth.uid()));

create policy "Creators or members can insert memberships" on public.group_members
  for insert with check (
    exists (select 1 from public.groups where groups.id = group_members.group_id and groups.created_by = auth.uid())
    or (auth.uid() = group_members.user_id)
  );

create policy "Creators or members can delete memberships" on public.group_members
  for delete using (
    exists (select 1 from public.groups where groups.id = group_members.group_id and groups.created_by = auth.uid())
    or (auth.uid() = group_members.user_id)
  );

-- EXPENSES POLICIES
create policy "Members can view group expenses" on public.expenses
  for select using (
    (group_id is null and (paid_by = auth.uid() or exists (
      select 1 from public.expense_splits
      where expense_splits.expense_id = expenses.id and expense_splits.user_id = auth.uid()
    )))
    or
    (group_id is not null and public.check_is_group_member(group_id, auth.uid()))
  );

create policy "Members can add expenses" on public.expenses
  for insert with check (
    (group_id is null and auth.uid() = paid_by)
    or
    (group_id is not null and public.check_is_group_member(group_id, auth.uid()))
  );

create policy "Creators can edit/update expenses" on public.expenses
  for update using (auth.uid() = paid_by);

create policy "Creators can delete expenses" on public.expenses
  for delete using (auth.uid() = paid_by);

-- EXPENSE SPLITS POLICIES
create policy "Members can view splits" on public.expense_splits
  for select using (
    auth.uid() = user_id or exists (
      select 1 from public.expenses
      where expenses.id = expense_splits.expense_id and (
        expenses.paid_by = auth.uid() or (
          expenses.group_id is not null and public.check_is_group_member(expenses.group_id, auth.uid())
        )
      )
    )
  );

create policy "Payer can insert splits" on public.expense_splits
  for insert with check (
    exists (select 1 from public.expenses where expenses.id = expense_splits.expense_id and expenses.paid_by = auth.uid())
  );

create policy "Payer can edit splits" on public.expense_splits
  for update using (
    exists (select 1 from public.expenses where expenses.id = expense_splits.expense_id and expenses.paid_by = auth.uid())
  );

create policy "Payer can delete splits" on public.expense_splits
  for delete using (
    exists (select 1 from public.expenses where expenses.id = expense_splits.expense_id and expenses.paid_by = auth.uid())
  );

-- SETTLEMENTS POLICIES
create policy "Members can view settlements" on public.settlements
  for select using (
    auth.uid() = payer_id or auth.uid() = payee_id or (
      group_id is not null and public.check_is_group_member(group_id, auth.uid())
    )
  );

create policy "Payer can add settlements" on public.settlements
  for insert with check (auth.uid() = payer_id);

create policy "Payer or payee can update/delete settlements" on public.settlements
  for all using (auth.uid() = payer_id or auth.uid() = payee_id);

-- ACTIVITIES POLICIES
create policy "Users can view relevant activities" on public.activities
  for select using (
    (group_id is not null and public.check_is_group_member(group_id, auth.uid()))
    or
    (group_id is null and auth.uid() = user_id)
  );

-- =========================================================================
-- 4. Database Functions & Triggers
-- =========================================================================

-- UNIQUE EXPENSE ID GENERATION (EXP-XXXXX)
create or replace function public.generate_expense_id()
returns text as $$
declare
  chars text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; -- avoid confusing chars like 0, O, 1, I, etc.
  result text := 'EXP-';
  i integer;
begin
  for i in 1..5 loop
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  end loop;
  return result;
end;
$$ language plpgsql security definer;

-- AUTOMATIC USER CREATION TRIGGER
create or replace function public.handle_new_user()
returns trigger as $$
declare
  new_expense_id text;
  success boolean := false;
  i integer;
begin
  -- Try generating a unique ID (maximum of 10 attempts to prevent infinite collision loop)
  for i in 1..10 loop
    new_expense_id := public.generate_expense_id();
    begin
      insert into public.users (id, name, email, expense_id, avatar_url)
      values (
        new.id,
        coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
        new.email,
        new_expense_id,
        new.raw_user_meta_data->>'avatar_url'
      );
      success := true;
      exit;
    exception when unique_violation then
      -- Collision occurred, retry loop
    end;
  end loop;
  
  if not success then
    raise exception 'Failed to generate a unique Expense ID after 10 attempts';
  end if;
  
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- TRIGGER: AUTOMATIC ACTIVITY LOGGING - EXPENSE ADDED
create or replace function public.handle_expense_added()
returns trigger as $$
declare
  payer_name text;
  group_name text;
begin
  select name into payer_name from public.users where id = new.paid_by;
  
  if new.group_id is not null then
    select name into group_name from public.groups where id = new.group_id;
    -- Insert activity entry for each member of the group
    insert into public.activities (user_id, group_id, type, entity_id, description)
    select gm.user_id, new.group_id, 'expense_added', new.id, 
           payer_name || ' added the expense "' || new.title || '" in group "' || group_name || '"'
    from public.group_members gm
    where gm.group_id = new.group_id;
  else
    -- Log for creator only (no group)
    insert into public.activities (user_id, type, entity_id, description)
    values (new.paid_by, 'expense_added', new.id, payer_name || ' added the expense "' || new.title || '"');
  end if;
  
  return new;
end;
$$ language plpgsql security definer;

create trigger on_expense_added
  after insert on public.expenses
  for each row execute procedure public.handle_expense_added();

-- TRIGGER: AUTOMATIC ACTIVITY LOGGING - SETTLEMENT COMPLETED
create or replace function public.handle_settlement_added()
returns trigger as $$
declare
  payer_name text;
  payee_name text;
  group_name text;
begin
  select name into payer_name from public.users where id = new.payer_id;
  select name into payee_name from public.users where id = new.payee_id;
  
  if new.group_id is not null then
    select name into group_name from public.groups where id = new.group_id;
    -- Insert activity entry for each member of the group
    insert into public.activities (user_id, group_id, type, entity_id, description)
    select gm.user_id, new.group_id, 'settlement_completed', new.id,
           payer_name || ' paid ' || payee_name || ' $' || new.amount::text || ' via ' || replace(new.payment_method, '_', ' ') || ' in group "' || group_name || '"'
    from public.group_members gm
    where gm.group_id = new.group_id;
  else
    -- Log for payer and payee
    insert into public.activities (user_id, type, entity_id, description)
    values (new.payer_id, 'settlement_completed', new.id, payer_name || ' settled $' || new.amount::text || ' with ' || payee_name);
    
    insert into public.activities (user_id, type, entity_id, description)
    values (new.payee_id, 'settlement_completed', new.id, payer_name || ' settled $' || new.amount::text || ' with ' || payee_name);
  end if;
  
  return new;
end;
$$ language plpgsql security definer;

create trigger on_settlement_added
  after insert on public.settlements
  for each row execute procedure public.handle_settlement_added();

-- TRIGGER: AUTOMATIC ACTIVITY LOGGING - RECEIPT UPLOADED
create or replace function public.handle_expense_updated()
returns trigger as $$
declare
  updater_name text;
  group_name text;
begin
  -- Check if receipt was newly added
  if (old.receipt_url is null and new.receipt_url is not null) or (old.receipt_url <> new.receipt_url and new.receipt_url is not null) then
    select name into updater_name from public.users where id = new.paid_by;
    
    if new.group_id is not null then
      select name into group_name from public.groups where id = new.group_id;
      insert into public.activities (user_id, group_id, type, entity_id, description)
      select gm.user_id, new.group_id, 'receipt_uploaded', new.id,
             updater_name || ' uploaded a receipt for "' || new.title || '" in "' || group_name || '"'
      from public.group_members gm
      where gm.group_id = new.group_id;
    else
      insert into public.activities (user_id, type, entity_id, description)
      values (new.paid_by, 'receipt_uploaded', new.id, updater_name || ' uploaded a receipt for "' || new.title || '"');
    end if;
  end if;
  
  return new;
end;
$$ language plpgsql security definer;

create trigger on_expense_updated
  after update on public.expenses
  for each row execute procedure public.handle_expense_updated();

-- TRIGGER: AUTOMATIC ACTIVITY LOGGING - GROUP JOINED
create or replace function public.handle_group_member_added()
returns trigger as $$
declare
  member_name text;
  group_name text;
begin
  select member_name from public.users where id = new.user_id into member_name;
  select name from public.groups where id = new.group_id into group_name;
  
  -- Log for all group members (so the whole group knows someone joined)
  insert into public.activities (user_id, group_id, type, entity_id, description)
  select gm.user_id, new.group_id, 'group_joined', new.id,
         member_name || ' joined the group "' || group_name || '"'
  from public.group_members gm
  where gm.group_id = new.group_id;
  
  return new;
end;
$$ language plpgsql security definer;

create trigger on_group_member_added
  after insert on public.group_members
  for each row execute procedure public.handle_group_member_added();
