import { NextRequest, NextResponse } from 'next/server';
import { fetchAndStoreFeeds } from '@/lib/feeds';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const result = await fetchAndStoreFeeds();
    return NextResponse.json({
      ok: !result.error,
      inserted: result.inserted,
      sourcesAttempted: result.sources,
      durationMs: result.durationMs,
      error: result.error,
      ranAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Fetch feeds failed:', err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Unknown error',
        ranAt: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
