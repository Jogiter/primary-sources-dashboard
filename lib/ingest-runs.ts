import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface IngestRunRecord {
  startedAt: string;
  finishedAt: string | null;
  inserted: number;
  sourcesAttempted: number;
  durationMs: number | null;
  error: string | null;
}

export interface IngestRunWrite {
  startedAt: Date;
  finishedAt: Date;
  inserted: number;
  sourcesAttempted: number;
  durationMs: number;
  error?: string;
}

function getServiceClient(): SupabaseClient | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return null;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!serviceKey) return null;
  return createClient(supabaseUrl, serviceKey);
}

export async function recordIngestRun(write: IngestRunWrite): Promise<void> {
  const supabase = getServiceClient();
  if (!supabase) return;

  const { error } = await supabase.from('ingest_runs').insert({
    started_at: write.startedAt.toISOString(),
    finished_at: write.finishedAt.toISOString(),
    inserted: write.inserted,
    sources_attempted: write.sourcesAttempted,
    duration_ms: write.durationMs,
    error: write.error ?? null,
  });

  if (error) {
    console.warn('ingest_runs insert failed (table may be missing):', error.message);
  }
}

export async function fetchLastIngestRun(): Promise<IngestRunRecord | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return null;

  const supabase = createClient(supabaseUrl, anonKey);
  const { data, error } = await supabase
    .from('ingest_runs')
    .select('started_at, finished_at, inserted, sources_attempted, duration_ms, error')
    .order('finished_at', { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;

  return {
    startedAt: data.started_at,
    finishedAt: data.finished_at,
    inserted: data.inserted,
    sourcesAttempted: data.sources_attempted,
    durationMs: data.duration_ms,
    error: data.error,
  };
}