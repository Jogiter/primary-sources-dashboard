import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import { sources } from '@/lib/sources';

export const revalidate = 600; // Cache for 10 minutes
export const runtime = 'nodejs';
export const maxDuration = 60;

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
  aiGenerated: boolean;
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

function extractCoreViewLocal(title: string, snippet: string, language: 'en' | 'zh'): string {
  const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
  const t = clean(title);
  const sn = clean(snippet);

  if (!sn) return language === 'zh' ? `核心：${t}` : `Core: ${t}`;

  const sentences = sn.split(/(?<=[.!?\u3002\uff01\uff3f])\s+/);
  let core = sentences[0] || sn;

  if (core.length > 160) {
    core = core.slice(0, 150).trim() + (language === 'zh' ? '…' : '...');
  }

  return language === 'zh' ? `核心观点：${core}` : `Core view: ${core}`;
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

async function generateCoreViewWithDeepSeek(
  title: string,
  content: string,
  language: 'en' | 'zh'
): Promise<string | null> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return null;

  const system =
    language === 'zh'
      ? '你是一位精准的新闻提炼助手。只输出1-2句核心观点，帮助读者一眼判断这条信息是否值得深入阅读。保持客观、简洁，突出关键事实或结论。不要额外解释。'
      : 'You are a precise news summarizer. Output only a 1-2 sentence core viewpoint that helps the reader quickly decide if the information is worth reading further. Be objective and concise. Highlight key facts or conclusions. No extra commentary.';

  const userPrompt =
    language === 'zh'
      ? `标题：${title}\n\n内容：${content.slice(0, 2800)}`
      : `Title: ${title}\n\nContent: ${content.slice(0, 2800)}`;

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

    if (!res.ok) {
      console.error('DeepSeek API error:', res.status);
      return null;
    }

    const data = await res.json();
    const contentOut = data.choices?.[0]?.message?.content?.trim();
    return contentOut || null;
  } catch (err) {
    console.error('DeepSeek call failed:', err);
    return null;
  }
}

async function enrichItemWithCoreView(raw: Omit<FeedItem, 'coreView' | 'aiGenerated'>): Promise<FeedItem> {
  let fullText = '';
  if (raw.link) {
    fullText = await fetchArticleText(raw.link);
  }

  const contentForAI = fullText.length > 200 ? fullText : raw.contentSnippet;

  const aiView = await generateCoreViewWithDeepSeek(raw.title, contentForAI, raw.language);

  if (aiView) {
    return {
      ...raw,
      coreView: aiView,
      aiGenerated: true,
    };
  }

  return {
    ...raw,
    coreView: extractCoreViewLocal(raw.title, raw.contentSnippet, raw.language),
    aiGenerated: false,
  };
}

export async function GET() {
  const sourcesWithRss = sources.filter((s) => s.rss);

  const results = await Promise.allSettled(
    sourcesWithRss.map(async (source): Promise<SourceResult> => {
      try {
        const feed = await parser.parseURL(source.rss!);
        const rawItems = (feed.items || []).slice(0, 5).map((item) => {
          const title = item.title?.trim() || 'Untitled';
          const contentSnippet = (item.contentSnippet || item.content || item.summary || '')
            .replace(/<[^>]*>/g, '')
            .slice(0, 280);
          return {
            title,
            link: item.link || source.url,
            pubDate: item.pubDate || item.isoDate || null,
            contentSnippet,
            sourceId: source.id,
            sourceName: source.name,
            category: source.category,
            language: source.language,
          };
        });

        // Enrich with AI / local core view (limited concurrency via sequential for safety on Hobby)
        const enriched: FeedItem[] = [];
        for (const raw of rawItems) {
          try {
            const item = await enrichItemWithCoreView(raw);
            enriched.push(item);
          } catch {
            enriched.push({
              ...raw,
              coreView: extractCoreViewLocal(raw.title, raw.contentSnippet, raw.language),
              aiGenerated: false,
            });
          }
        }

        return { sourceId: source.id, items: enriched, ok: true };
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
    aiEnabled: !!process.env.DEEPSEEK_API_KEY,
  });
}
