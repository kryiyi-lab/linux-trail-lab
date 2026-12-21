-- One versioned snapshot per learner. The browser uses a publishable key.
create table public.trail_progress (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null default 1,
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and
    (payload ->> 'format') is not distinct from 'linux-trail-progress-v1' and
    jsonb_typeof(payload -> 'ops') is not distinct from 'object' and
    jsonb_typeof(payload -> 'lessons') is not distinct from 'array' and
    octet_length(payload::text) <= 2097152
  ),
  updated_at timestamptz not null default now()
);
alter table public.trail_progress enable row level security;
revoke all on public.trail_progress from public, anon, authenticated;
grant select, insert(payload), update(payload) on public.trail_progress to authenticated;
create policy "read own training" on public.trail_progress for select to authenticated
  using (user_id = (select auth.uid()));
create policy "create own training" on public.trail_progress for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "update own training" on public.trail_progress for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Clients cannot provide or roll back the revision. PATCH includes the revision
-- last read, so a stale writer gets zero rows instead of overwriting another tab.
create function public.trail_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.trail_version() from public, anon, authenticated;
create trigger trail_version before update on public.trail_progress
for each row execute function public.trail_version();
