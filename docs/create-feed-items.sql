-- Run this in Supabase SQL Editor
-- Table for stored feed items (keep last 5 days)

create table if not exists public.feed_items (
  id uuid primary key default gen_random_uuid(),
  source_id text not null,
  title text not null,
  link text not null unique,
  pub_date timestamptz,
  content_snippet text,
  core_view text,
  ai_generated boolean default false,
  category text,
  language text,
  created_at timestamptz default now()
);

create index if not exists idx_feed_items_pub_date on public.feed_items (pub_date desc);
create index if not exists idx_feed_items_source on public.feed_items (source_id);
create index if not exists idx_feed_items_created on public.feed_items (created_at);

-- Optional: disable RLS for simplicity with service role, or enable and add policies
alter table public.feed_items enable row level security;

-- Allow public read (frontend)
create policy "Allow public read" on public.feed_items
  for select using (true);

-- Allow service role full access (cron will use service role key)
-- Service role bypasses RLS by default
