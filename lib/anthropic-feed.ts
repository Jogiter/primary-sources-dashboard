import type { IngestCandidate } from '@/lib/ingest';

const NEWS_URL = 'https://www.anthropic.com/news';
const ORIGIN = 'https://www.anthropic.com';

const FETCH_HEADERS = {
  'User-Agent': 'PrimarySourcesDashboard/1.0 (+https://primary-sources-dashboard.vercel.app)',
  Accept: 'text/html,application/xhtml+xml',
};

const TITLE_LINK_RE =
  /<a[^>]+class="[^"]*_title-link[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;

function stripHtml(text: string): string {
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function toAbsoluteUrl(href: string): string {
  if (href.startsWith('http')) return href;
  return `${ORIGIN}${href.startsWith('/') ? '' : '/'}${href}`;
}

/**
 * 从 Anthropic 新闻列表页解析条目（无官方 RSS，逻辑参考 RSSHub /anthropic/news）。
 */
export async function fetchAnthropicNewsItems(): Promise<IngestCandidate[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);
  let html: string;
  try {
    const res = await fetch(NEWS_URL, { headers: FETCH_HEADERS, signal: controller.signal });
    if (!res.ok) return [];
    html = await res.text();
  } catch {
    return [];
  } finally {
    clearTimeout(timeoutId);
  }

  const seen = new Set<string>();
  const items: IngestCandidate[] = [];

  for (const match of html.matchAll(TITLE_LINK_RE)) {
    const href = match[1];
    const title = stripHtml(match[2]);
    if (!title) continue;
    const link = toAbsoluteUrl(href);
    if (seen.has(link)) continue;
    seen.add(link);
    items.push({
      sourceId: 'anthropic',
      title,
      link,
      snippet: '',
      pubDate: null,
    });
  }

  return items;
}