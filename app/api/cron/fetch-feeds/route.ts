import { NextRequest, NextResponse } from 'next/server';
import { waitUntil } from '@vercel/functions';
import { fetchAndStoreFeeds } from '@/lib/feeds';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  // Fire-and-forget: return immediately, work continues in background
  const work = fetchAndStoreFeeds().catch((err) => {
    console.error('Background fetch failed:', err);
  });
  waitUntil(work);

  return NextResponse.json({
    ok: true,
    started: true,
    message: 'Feed fetch started in background',
    ranAt: new Date().toISOString(),
  });
}
