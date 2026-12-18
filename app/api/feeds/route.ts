import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import { sources } from '@/lib/sources';

export const revalidate = 600; // Cache for 10 minutes
export const runtime = 'nodejs';

const parser = new Parser({
  timeout: 12000,
  headers: {
    'User-Agent': 'PrimarySourcesDashboard/1.0 (+https://primary-sources-dashboard.vercel.app)',
    'Accept': 'application/rss+xml, application/xml, text/xml, */*',
  },
});

interface FeedItem {
  title: string;
  link: string;
  pubDate: string | null;
  contentSnippet: string;
  coreView: string;
  sourceId: string;
  sourceName: string;
  category: string;
  language: 'en' | 'zh';
}

interface SourceResult {
  sourceId: string;
  items: FeedItem[];
  ok: boolean;
}

/**
 * Lightweight local core viewpoint extractor.
 * Produces a concise 1-sentence core view from title + snippet.
 * Can be replaced later with real LLM (env var gated).
 */
function extractCoreView(title: string, snippet: string, language: 'en' | 'zh'): string {
  const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
  const t = clean(title);
  const sn = clean(snippet);

  if (!sn) return language === 'zh' ? `核心：${t}` : `Core: ${t}`;

  // Prefer first meaningful sentence from snippet, fall back to truncated snippet
  const sentences = sn.split(/(?<=[.!?\u3002\uff01\uff1f])\s+/);
  let core = sentences[0] || sn;

  if (core.length > 160) {
    core = core.slice(0, 150).trim() + (language === 'zh' ? '…' : '...');
  }

  // Prefix for clarity
  if (language === 'zh') {
    return `核心观点：${core}`;
  }
  return `Core view: ${core}`;
}

export async function GET() {
  const sourcesWithRss = sources.filter((s) => s.rss);

  const results = await Promise.allSettled(
    sourcesWithRss.map(async (source): Promise<SourceResult> => {
      try {
        const feed = await parser.parseURL(source.rss!);
        const items: FeedItem[] = (feed.items || [])
          .slice(0, 6)
          .map((item) => {
            const title = item.title?.trim() || 'Untitled';
            const contentSnippet = (item.contentSnippet || item.content || item.summary || '')
              .replace(/<[^>]*>/g, '')
              .slice(0, 280);
            const language = source.language;

            return {
              title,
              link: item.link || source.url,
              pubDate: item.pubDate || item.isoDate || null,
              contentSnippet,
              coreView: extractCoreView(title, contentSnippet, language),
              sourceId: source.id,
              sourceName: source.name,
              category: source.category,
              language,
            };
          });
        return { sourceId: source.id, items, ok: true };
      } catch (err) {
        console.error(`RSS fetch failed for ${source.name}:`, err);
        return { sourceId: source.id, items: [], ok: false };
      }
    })
  );

  const allItems: FeedItem[] = [];
  for (const result of results) {
    if (result.status === 'fulfilled') {
      allItems.push(...result.value.items);
    }
  }

  allItems.sort((a, b) => {
    const ta = a.pubDate ? new Date(a.pubDate).getTime() : 0;
    const tb = b.pubDate ? new Date(b.pubDate).getTime() : 0;
    return tb - ta;
  });

  return NextResponse.json({
    items: allItems,
    count: allItems.length,
    fetchedAt: new Date().toISOString(),
    sourcesAttempted: sourcesWithRss.length,
  });
}
