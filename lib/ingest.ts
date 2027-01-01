import { isTitleOnlyContent } from '@/lib/briefing';
import { sources } from '@/lib/sources';

export const ITEMS_PER_SOURCE = 6;

export interface IngestCandidate {
  sourceId: string;
  title: string;
  link: string;
  snippet: string;
  pubDate: string | null;
}

export interface BlockRule {
  id: string;
  match: (item: IngestCandidate) => boolean;
}

const SOURCE_NAMES = new Map(sources.map((source) => [source.id, source.name]));

/** Google News 等代理在缺标题时常出现 `- SourceName` 或仅源名。 */
export function isPlaceholderTitle(title: string, sourceId: string): boolean {
  const trimmed = title.trim();
  if (!trimmed) return true;
  if (/^untitled$/i.test(trimmed)) return true;
  const sourceName = SOURCE_NAMES.get(sourceId);
  if (!sourceName) return false;
  const nameLower = sourceName.toLowerCase();
  if (trimmed.toLowerCase() === nameLower) return true;
  const dashMatch = trimmed.match(/^\s*-\s*(.+?)\s*$/);
  if (dashMatch && dashMatch[1].trim().toLowerCase() === nameLower) return true;
  return false;
}

export const BLOCK_RULES: BlockRule[] = [
  {
    id: 'placeholder-title',
    match: (item) => isPlaceholderTitle(item.title, item.sourceId),
  },
  {
    id: 'ap-sports',
    match: (item) =>
      item.sourceId === 'ap' &&
      /\b(?:NFL|NBA|MLB|NHL|Super Bowl|scores?|standings?|schedules?|playoffs?)\b/i.test(item.title),
  },
  {
    id: 'bbc-weather-travel',
    match: (item) =>
      item.sourceId === 'bbc' &&
      /\b(?:weather|rain|winds?|beach(?:es)?|festive swims?|holiday travel|Boxing Day plans)\b/i.test(item.title),
  },
  {
    id: 'china-local-reprint',
    match: (item) => {
      if (/寻宝记|山西新闻网/.test(item.title)) return true;
      return /中新网福建/.test(item.title) && !/国台办/.test(item.title);
    },
  },
  {
    id: 'ft-cnbc-lifestyle',
    match: (item) =>
      (item.sourceId === 'ft' || item.sourceId === 'cnbc') &&
      /\b(?:TV review|recipe|dating|lifestyle|profile|Twixtmas|countryside)\b|剧评/i.test(item.title),
  },
  {
    id: 'agency-topic-stub',
    match: (item) => {
      const t = item.title.trim();
      if (t.length > 72) return false;
      return /\s-\s(?:AP News|Associated Press|Reuters|Financial Times|BBC News)$/i.test(t);
    },
  },
];

export function isBlockedItem(item: IngestCandidate): boolean {
  return BLOCK_RULES.some((rule) => rule.match(item));
}

function pubDateMs(pubDate: string | null): number | null {
  if (!pubDate) return null;
  const ms = Date.parse(pubDate);
  return Number.isNaN(ms) ? null : ms;
}

function comparePubDateDesc(a: IngestCandidate, b: IngestCandidate): number {
  const aMs = pubDateMs(a.pubDate);
  const bMs = pubDateMs(b.pubDate);
  if (aMs === null && bMs === null) return 0;
  if (aMs === null) return 1;
  if (bMs === null) return -1;
  return bMs - aMs;
}

export function selectIngestItems<T extends IngestCandidate>(items: T[]): T[] {
  return [...items]
    .sort(comparePubDateDesc)
    .filter((item) => !isBlockedItem(item))
    .slice(0, ITEMS_PER_SOURCE);
}

export function canFetchArticle(link: string): boolean {
  const trimmed = link.trim();
  if (!trimmed) return false;
  try {
    const host = new URL(trimmed).hostname.toLowerCase();
    return host !== 'news.google.com' && !host.endsWith('.news.google.com');
  } catch {
    return !/news\.google\.com/i.test(trimmed);
  }
}

export { isTitleOnlyContent };

export function titleOnlyCoreView(title: string): string {
  return title;
}
