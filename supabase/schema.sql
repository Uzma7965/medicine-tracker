begin;
create table public.medicines (
  id integer generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  scheduled_dates date[],
  name text not null, dose text not null, time text not null
);
-- Snapshots survive removal of a medicine from the schedule.
create table public.dose_logs (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  medicine_id integer not null, day date not null,
  name text not null, dose text not null, time text not null,
  status text not null check (status in ('Taken','Skipped')),
  primary key (user_id, medicine_id, day)
);
create index medicines_owner on public.medicines(user_id);
alter table public.medicines enable row level security;
alter table public.dose_logs enable row level security;
revoke all on public.medicines, public.dose_logs from anon, authenticated;
grant select,insert,update,delete on public.medicines, public.dose_logs to authenticated;
create policy own_medicines on public.medicines for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_logs on public.dose_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
commit;
