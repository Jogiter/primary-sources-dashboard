import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { DISPLAY_LIMIT } from '@/lib/feed-quality';
import { fetchLastIngestRun } from '@/lib/ingest-runs';
import { sources } from '@/lib/sources';

export const revalidate = 60;

const sourceMap = new Map(sources.map((s) => [s.id, s]));

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    // Graceful fallback when env vars not set (local build / no Supabase)
    return NextResponse.json({
      items: [],
      count: 0,
      fetchedAt: new Date().toISOString(),
      sourcesAttempted: 0,
      aiEnabled: !!process.env.DEEPSEEK_API_KEY,
      note: 'Supabase not configured - configure NEXT_PUBLIC_SUPABASE_URL and ANON_KEY or run create-feed-items.sql',
    });
  }

  const supabase = createClient(supabaseUrl, anonKey);

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 5);

  const { data, error } = await supabase
    .from('feed_items')
    .select('*')
    .gte('pub_date', cutoff.toISOString())
    .order('pub_date', { ascending: false })
    .limit(DISPLAY_LIMIT);

  if (error) {
    console.error('DB read failed:', error);
    return NextResponse.json({ items: [], error: error.message }, { status: 500 });
  }

  const items = (data || []).map((row) => {
    const src = sourceMap.get(row.source_id);
    return {
      title: row.title,
      link: row.link,
      pubDate: row.pub_date,
      contentSnippet: row.content_snippet || '',
      coreView: row.core_view || '',
      aiGenerated: row.ai_generated,
      sourceId: row.source_id,
      sourceName: src?.name || row.source_id,
      category: row.category,
      language: row.language,
    };
  });

  const lastIngest = await fetchLastIngestRun();

  return NextResponse.json({
    items,
    count: items.length,
    displayLimit: DISPLAY_LIMIT,
    fetchedAt: new Date().toISOString(),
    sourcesAttempted: new Set(items.map((i) => i.sourceId)).size,
    aiEnabled: !!process.env.DEEPSEEK_API_KEY,
    lastIngest,
  });
}
