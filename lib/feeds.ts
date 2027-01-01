import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import Parser from 'rss-parser';
import { cleanSnippet, isSnippetTooShort } from '@/lib/briefing';
import {
  canFetchArticle,
  isTitleOnlyContent,
  selectIngestItems,
  titleOnlyCoreView,
} from '@/lib/ingest';
import {
  rememberTitle,
  shouldSkipAsDuplicate,
} from '@/lib/dedup';
import { shouldSkipIngestWrite } from '@/lib/feed-quality';
import { fetchAnthropicNewsItems } from '@/lib/anthropic-feed';
import { recordIngestRun } from '@/lib/ingest-runs';
import { resolveSourceRssUrl } from '@/lib/source-rss';
import { sources } from '@/lib/sources';

const parser = new Parser({
  timeout: 12000,
  headers: {
    'User-Agent': 'PrimarySourcesDashboard/1.0 (+https://primary-sources-dashboard.vercel.app)',
    'Accept': 'application/rss+xml, application/xml, text/xml, */*',
  },
});

export interface FeedItem {
  source_id: string;
  title: string;
  link: string;
  pub_date: string | null;
  content_snippet: string;
  core_view: string;
  ai_generated: boolean;
  category: string;
  language: 'en' | 'zh';
}

function extractCoreViewLocal(title: string, snippet: string): string {
  const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
  const t = clean(title);
  const sn = clean(snippet);
  if (!sn) return `核心：${t}`;
  const sentences = sn.split(/(?<=[.!?\u3002\uff01\uff3f])\s+/);
  let core = sentences[0] || sn;
  if (core.length > 160) core = core.slice(0, 150).trim() + '…';
  return `核心观点：${core}`;
}

const ARTICLE_FETCH_CONCURRENCY = 3;
let articleFetchesInFlight = 0;
const articleFetchWaiters: Array<() => void> = [];

async function withArticleFetchSlot<T>(work: () => Promise<T>): Promise<T> {
  while (articleFetchesInFlight >= ARTICLE_FETCH_CONCURRENCY) {
    await new Promise<void>((resolve) => {
      articleFetchWaiters.push(resolve);
    });
  }
  articleFetchesInFlight += 1;
  try {
    return await work();
  } finally {
    articleFetchesInFlight -= 1;
    articleFetchWaiters.shift()?.();
  }
}

async function fetchArticleText(url: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'PrimarySourcesDashboard/1.0 (+https://primary-sources-dashboard.vercel.app)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    clearTimeout(timeoutId);
    if (!res.ok) return '';
    const html = await res.text();
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return text.slice(0, 3500);
  } catch {
    return '';
  }
}

async function generateCoreViewWithDeepSeek(title: string, content: string): Promise<string | null> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return null;

  const system =
    '你是一位用大白话讲事的新闻助手。请用中文输出1-2句核心观点，帮助读者一眼判断这条信息是否值得深读。' +
    '要求：去掉行话和冗余修饰，用口语化的短句，像一个人在跟另一个人说话一样简单明了。保持客观，突出关键事实或结论。不要额外解释。';

  const userPrompt = `标题：${title}\n\n内容：${content.slice(0, 2800)}`;

  try {
    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 180,
        temperature: 0.3,
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

export interface FetchAndStoreResult {
  inserted: number;
  sources: number;
  durationMs: number;
  error?: string;
}

async function loadRecentTitleOwners(supabase: SupabaseClient): Promise<Map<string, string>> {
  const since = new Date();
  since.setHours(since.getHours() - 72);
  const { data } = await supabase
    .from('feed_items')
    .select('title, source_id')
    .gte('pub_date', since.toISOString())
    .limit(2000);

  const map = new Map<string, string>();
  const rows = (data ?? []) as Array<{ title: string | null; source_id: string | null }>;
  for (const row of rows) {
    if (row.title && row.source_id) {
      rememberTitle(row.title, row.source_id, map);
    }
  }
  return map;
}

export async function fetchAndStoreFeeds(): Promise<FetchAndStoreResult> {
  const startedAt = new Date();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    console.warn('Supabase URL not configured, skipping feed storage');
    return { inserted: 0, sources: 0, durationMs: 0 };
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const supabase = createClient(supabaseUrl, serviceKey);

  const sourcesWithRss = sources.filter(
    (s) => s.feedType === 'anthropic-html' || !!resolveSourceRssUrl(s)
  );
  let inserted = 0;
  let runError: string | undefined;

  let titleOwners: Map<string, string>;
  try {
    titleOwners = await loadRecentTitleOwners(supabase);
  } catch (err) {
    console.warn('Title dedup prefetch failed:', err);
    titleOwners = new Map();
  }

  const concurrency = 4;
  try {
  for (let i = 0; i < sourcesWithRss.length; i += concurrency) {
    const batch = sourcesWithRss.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (source) => {
        try {
          let mapped: Array<{
            sourceId: string;
            title: string;
            link: string;
            snippet: string;
            pubDate: string | null;
            contentSnippet: string;
          }>;

          if (source.feedType === 'anthropic-html') {
            const anthropicItems = await fetchAnthropicNewsItems();
            mapped = anthropicItems.map((item) => ({
              ...item,
              contentSnippet: item.snippet,
            }));
          } else {
            const rssUrl = resolveSourceRssUrl(source);
            if (!rssUrl) return;
            const feed = await parser.parseURL(rssUrl);
            mapped = (feed.items || []).map((item) => {
            const title = item.title?.trim() || 'Untitled';
            const link = item.link || source.url;
            const contentSnippet = cleanSnippet(
              (item.contentSnippet || item.content || item.summary || '').replace(/<[^>]*>/g, '')
            ).slice(0, 280);
            const pubDate = item.pubDate || item.isoDate || null;
            return {
              sourceId: source.id,
              title,
              link,
              snippet: contentSnippet,
              pubDate,
              contentSnippet,
            };
          });
          }
          const rawItems = selectIngestItems(mapped);

          for (const item of rawItems) {
            const title = item.title;
            const link = item.link;
            const contentSnippet = item.contentSnippet;
            const pubDate = item.pubDate;

            if (shouldSkipAsDuplicate(title, source.id, titleOwners)) {
              continue;
            }

            let coreView: string;
            let aiGenerated: boolean;

            if (isTitleOnlyContent(title, contentSnippet)) {
              coreView = titleOnlyCoreView(title);
              aiGenerated = false;
            } else {
              let modelInput = contentSnippet;
              if (
                process.env.DEEPSEEK_API_KEY &&
                isSnippetTooShort(contentSnippet) &&
                canFetchArticle(link)
              ) {
                const articleText = await withArticleFetchSlot(() => fetchArticleText(link));
                if (articleText) modelInput = articleText;
              }

              const aiView = await generateCoreViewWithDeepSeek(title, modelInput);
              coreView =
                aiView || extractCoreViewLocal(title, cleanSnippet(modelInput) || contentSnippet);
              aiGenerated = !!aiView;
            }

            if (shouldSkipIngestWrite({ title, snippet: contentSnippet, link, aiGenerated })) {
              continue;
            }

            const row: FeedItem = {
              source_id: source.id,
              title,
              link,
              pub_date: pubDate,
              content_snippet: contentSnippet,
              core_view: coreView,
              ai_generated: aiGenerated,
              category: source.category,
              language: source.language,
            };

            const { error } = await supabase.from('feed_items').upsert(row, { onConflict: 'link' });
            if (!error) {
              inserted++;
              rememberTitle(title, source.id, titleOwners);
            }
          }
        } catch (err) {
          console.error(`Fetch failed for ${source.name}:`, err);
        }
      })
    );
  }
  } catch (err) {
    runError = err instanceof Error ? err.message : String(err);
    console.error('fetchAndStoreFeeds failed:', err);
  }

  const finishedAt = new Date();
  const durationMs = finishedAt.getTime() - startedAt.getTime();
  await recordIngestRun({
    startedAt,
    finishedAt,
    inserted,
    sourcesAttempted: sourcesWithRss.length,
    durationMs,
    error: runError,
  });

  return { inserted, sources: sourcesWithRss.length, durationMs, error: runError };
}

export async function cleanupOldItems(): Promise<{ deleted: number }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    console.warn('Supabase URL not configured, skipping cleanup');
    return { deleted: 0 };
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const supabase = createClient(supabaseUrl, serviceKey);

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 5);

  const { error } = await supabase
    .from('feed_items')
    .delete()
    .lt('pub_date', cutoff.toISOString());

  if (error) throw error;
  return { deleted: 0 }; // count not available on delete without select options
}
