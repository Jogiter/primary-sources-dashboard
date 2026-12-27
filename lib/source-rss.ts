import type { Source } from '@/lib/sources';

const GOOGLE_NEWS_REUTERS_WORLD =
  'https://news.google.com/rss/search?q=when:24h+site:reuters.com/world&hl=en-US&gl=US&ceid=US:en';

/**
 * 解析实际抓取用的 RSS URL。Reuters 在配置 RSSHUB_BASE_URL 时走自建 RSSHub，否则用 Google News 世界版。
 */
export function resolveSourceRssUrl(source: Source): string | undefined {
  if (source.id === 'reuters') {
    const hub = process.env.RSSHUB_BASE_URL?.replace(/\/$/, '');
    if (hub) {
      return `${hub}/reuters/world?limit=30`;
    }
    return GOOGLE_NEWS_REUTERS_WORLD;
  }
  return source.rss;
}