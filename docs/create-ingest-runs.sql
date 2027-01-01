-- Run in Supabase SQL Editor after feed_items exists.
-- Records each cron ingest for observability.

create table if not exists public.ingest_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null,
  finished_at timestamptz,
  inserted integer not null default 0,
  sources_attempted integer not null default 0,
  duration_ms integer,
  error text,
  created_at timestamptz default now()
);

create index if not exists idx_ingest_runs_finished on public.ingest_runs (finished_at desc nulls last);

alter table public.ingest_runs enable row level security;

create policy "Allow public read ingest runs" on public.ingest_runs
  for select using (true);

-- Inserts use service role (bypasses RLS).