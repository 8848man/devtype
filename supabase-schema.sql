create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  result_type text,
  session_id text not null,
  created_at timestamptz not null default now()
);

alter table public.analytics_events enable row level security;

drop policy if exists "Allow anonymous analytics inserts" on public.analytics_events;
create policy "Allow anonymous analytics inserts"
on public.analytics_events
for insert
to anon
with check (
  event_name in (
    'web_entered',
    'result_viewed',
    'kakao_share_clicked',
    'friend_match_clicked',
    'course_recommendation_clicked'
  )
  and session_id <> ''
);

drop policy if exists "Block anonymous analytics reads" on public.analytics_events;
create policy "Block anonymous analytics reads"
on public.analytics_events
for select
to anon
using (false);

drop policy if exists "Block anonymous analytics updates" on public.analytics_events;
create policy "Block anonymous analytics updates"
on public.analytics_events
for update
to anon
using (false)
with check (false);

drop policy if exists "Block anonymous analytics deletes" on public.analytics_events;
create policy "Block anonymous analytics deletes"
on public.analytics_events
for delete
to anon
using (false);
