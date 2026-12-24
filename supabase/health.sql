create table if not exists public.health_entries (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users on delete cascade,
 kind text not null,
 day date not null,
 value text not null check (length(value) between 1 and 1000),
 created_at timestamptz not null default now()
);
alter table public.health_entries enable row level security;
revoke all on public.health_entries from public, anon, authenticated;
grant select, insert, delete on public.health_entries to authenticated;
create index if not exists health_owner on public.health_entries(user_id,created_at desc);
create unique index if not exists saved_once on public.health_entries(user_id,value) where kind='Saved';
do $$ begin
 create policy own_health on public.health_entries for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
exception when duplicate_object then null;
end $$;
