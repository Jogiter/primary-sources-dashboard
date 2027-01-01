export const CATEGORY_ORDER = [
  'AI一手',
  '国际通讯社',
  '中国官方',
  '投资市场',
  '科技开发者',
] as const;

export const DEFAULT_VISIBLE_COUNT = 4;
export const SHORT_SNIPPET_CHARS = 100;
export const MAX_SECTION_ITEMS = 20;

export interface FeedItem {
  title: string;
  link: string;
  pubDate: string | null;
  contentSnippet: string;
  coreView: string;
  aiGenerated?: boolean;
  sourceId: string;
  sourceName: string;
  category: string;
  language: 'en' | 'zh';
}

export interface CategorySection {
  category: string;
  items: FeedItem[];
  visibleCount: number;
}

export interface SourceHealth {
  id: string;
  name: string;
  itemCount: number;
}

export interface SourceRef {
  id: string;
  name: string;
}

const HN_NOISE =
  /^(Article URL|Comments URL|Points|# Comments)\s*:/i;

export function cleanSnippet(snippet: string): string {
  const withoutLines = snippet
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !HN_NOISE.test(line))
    .join(' ');

  return withoutLines
    .replace(/Article URL:\s*\S+/gi, ' ')
    .replace(/Comments URL:\s*\S+/gi, ' ')
    .replace(/Points:\s*\d+/gi, ' ')
    .replace(/# Comments:\s*\d+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSnippetTooShort(snippet: string): boolean {
  return cleanSnippet(snippet).length < SHORT_SNIPPET_CHARS;
}

export function cleanCoreView(coreView: string): string {
  const trimmed = coreView.trim();
  if (!trimmed) return '';
  const prefix = trimmed.startsWith('核心观点：')
    ? '核心观点：'
    : trimmed.startsWith('核心：')
      ? '核心：'
      : '';
  const body = cleanSnippet(prefix ? trimmed.slice(prefix.length) : trimmed);
  if (!body) return '';
  return `${prefix}${body}`;
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

function compactText(value: string): string {
  return normalizeText(value).replace(/[^\p{L}\p{N}]+/gu, '');
}

export function isTitleOnlyContent(title: string, snippet: string): boolean {
  const cleaned = cleanSnippet(snippet);
  if (!cleaned) return true;

  const compactTitle = compactText(title);
  const compactSnippet = compactText(cleaned);
  if (!compactSnippet) return true;
  if (compactSnippet === compactTitle) return true;
  return compactTitle.includes(compactSnippet) || compactSnippet.includes(compactTitle);
}

export function isTitleOnlyItem(item: FeedItem): boolean {
  return isTitleOnlyContent(item.title, item.contentSnippet);
}

export function categoryRank(category: string): number {
  const index = CATEGORY_ORDER.indexOf(category as (typeof CATEGORY_ORDER)[number]);
  return index === -1 ? CATEGORY_ORDER.length : index;
}

export function orderedCategories(categories: Iterable<string>): string[] {
  return Array.from(new Set(categories)).sort((a, b) => {
    const rank = categoryRank(a) - categoryRank(b);
    return rank !== 0 ? rank : a.localeCompare(b, 'zh-CN');
  });
}

export function groupByCategory(
  items: FeedItem[],
  expandedCategories: ReadonlySet<string>,
  defaultVisibleCount = DEFAULT_VISIBLE_COUNT,
  maxSectionItems = MAX_SECTION_ITEMS
): CategorySection[] {
  const buckets = new Map<string, FeedItem[]>();
  for (const item of items) {
    const list = buckets.get(item.category);
    if (list) list.push(item);
    else buckets.set(item.category, [item]);
  }

  return orderedCategories(buckets.keys()).map((category) => {
    const sectionItems = (buckets.get(category) || []).slice(0, maxSectionItems);
    const expanded = expandedCategories.has(category);
    return {
      category,
      items: sectionItems,
      visibleCount: expanded
        ? sectionItems.length
        : Math.min(defaultVisibleCount, sectionItems.length),
    };
  });
}

export function deriveSourceHealth(sources: SourceRef[], items: FeedItem[]): SourceHealth[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item.sourceId, (counts.get(item.sourceId) || 0) + 1);
  }

  return sources.map((source) => ({
    id: source.id,
    name: source.name,
    itemCount: counts.get(source.id) || 0,
  }));
}

export function missingSources(health: SourceHealth[]): SourceHealth[] {
  return health.filter((source) => source.itemCount === 0);
}

export function itemMatchesSearch(item: FeedItem, search: string): boolean {
  if (!search) return true;
  const q = search.toLowerCase();
  const snippet = cleanSnippet(item.contentSnippet).toLowerCase();
  return (
    item.title.toLowerCase().includes(q) ||
    item.sourceName.toLowerCase().includes(q) ||
    item.category.toLowerCase().includes(q) ||
    snippet.includes(q) ||
    cleanCoreView(item.coreView).toLowerCase().includes(q)
  );
}
