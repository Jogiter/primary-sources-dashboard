import { cleanCoreView, cleanSnippet, isTitleOnlyContent, type FeedItem } from '@/lib/briefing';

export const DISPLAY_LIMIT = 500;
export const DIGEST_PICK_COUNT = 10;
export const MAX_SECTION_ITEMS = 20;

const STUB_TITLE =
  /^(?:[\p{L}\p{N}\s.'’"«»\-]{1,50})\s-\s(?:AP News|Reuters|Financial Times|BBC News|CGTN)$/iu;

export function isGoogleNewsLink(link: string): boolean {
  const trimmed = link.trim();
  if (!trimmed) return false;
  try {
    const host = new URL(trimmed).hostname.toLowerCase();
    return host === 'news.google.com' || host.endsWith('.news.google.com');
  } catch {
    return /news\.google\.com/i.test(trimmed);
  }
}

export function isStubTitle(title: string): boolean {
  const t = title.trim();
  if (!t) return true;
  if (STUB_TITLE.test(t)) return true;
  if (/^[\p{L}\p{N}\s.'’"-]{1,12}$/u.test(t)) return true;
  return false;
}

export function coreViewBody(coreView: string): string {
  const cleaned = cleanCoreView(coreView);
  if (!cleaned) return '';
  if (cleaned.startsWith('核心观点：')) return cleaned.slice('核心观点：'.length).trim();
  if (cleaned.startsWith('核心：')) return cleaned.slice('核心：'.length).trim();
  return cleaned;
}

export function hasUsefulCoreView(item: Pick<FeedItem, 'title' | 'coreView'>): boolean {
  const body = coreViewBody(item.coreView);
  if (!body) return false;
  const compactTitle = item.title.replace(/\s+/g, ' ').trim().toLowerCase();
  const compactBody = body.replace(/\s+/g, ' ').trim().toLowerCase();
  if (compactBody === compactTitle) return false;
  if (compactTitle.includes(compactBody) || compactBody.includes(compactTitle)) return false;
  return body.length >= 8;
}

export function isWorthReading(item: FeedItem): boolean {
  if (isStubTitle(item.title)) return false;
  if (isTitleOnlyContent(item.title, item.contentSnippet)) {
    return !!item.aiGenerated && hasUsefulCoreView(item);
  }
  return !!item.aiGenerated || hasUsefulCoreView(item);
}

export function readerPriorityScore(item: FeedItem, now = Date.now()): number {
  let score = 0;
  if (item.aiGenerated) score += 40;
  if (hasUsefulCoreView(item)) score += 25;
  if (!isGoogleNewsLink(item.link)) score += 15;
  if (!isTitleOnlyContent(item.title, item.contentSnippet)) score += 10;

  if (item.pubDate) {
    const ageMs = now - Date.parse(item.pubDate);
    if (!Number.isNaN(ageMs)) {
      if (ageMs <= 24 * 60 * 60 * 1000) score += 20;
      else if (ageMs <= 48 * 60 * 60 * 1000) score += 10;
    }
  }
  if (isGoogleNewsLink(item.link)) score -= 12;
  if (isStubTitle(item.title)) score -= 50;
  return score;
}

export function sortByReaderPriority(items: FeedItem[]): FeedItem[] {
  const now = Date.now();
  return [...items].sort(
    (a, b) => readerPriorityScore(b, now) - readerPriorityScore(a, now)
  );
}

export function pickDigestItems(items: FeedItem[], limit = DIGEST_PICK_COUNT): FeedItem[] {
  const pool = sortByReaderPriority(items.filter(isWorthReading));
  const seen = new Set<string>();
  const picks: FeedItem[] = [];

  for (const item of pool) {
    const key = item.title.replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 80);
    if (seen.has(key)) continue;
    seen.add(key);
    picks.push(item);
    if (picks.length >= limit) break;
  }

  if (picks.length < limit) {
    for (const item of sortByReaderPriority(items)) {
      if (picks.some((p) => p.link === item.link)) continue;
      picks.push(item);
      if (picks.length >= limit) break;
    }
  }

  return picks;
}

export function shouldSkipIngestWrite(input: {
  title: string;
  snippet: string;
  link: string;
  aiGenerated: boolean;
}): boolean {
  if (isStubTitle(input.title)) return true;
  if (
    isTitleOnlyContent(input.title, input.snippet) &&
    isGoogleNewsLink(input.link) &&
    !input.aiGenerated
  ) {
    return true;
  }
  return false;
}