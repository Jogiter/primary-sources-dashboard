import { NextRequest, NextResponse } from 'next/server';
import { fetchAndStoreFeeds } from '@/lib/feeds';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const result = await fetchAndStoreFeeds();
    return NextResponse.json({ ok: true, ...result, ranAt: new Date().toISOString() });
  } catch (err) {
    console.error('Cron fetch failed:', err);
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
