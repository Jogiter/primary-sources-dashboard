'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import AuthButton from '@/components/AuthButton';
import SubscriptionPanel from '@/components/SubscriptionPanel';
import {
  CATEGORY_ORDER,
  cleanCoreView,
  cleanSnippet,
  deriveSourceHealth,
  groupByCategory,
  isTitleOnlyItem,
  itemMatchesSearch,
  missingSources,
  orderedCategories,
  type FeedItem,
} from '@/lib/briefing';
import {
  hasUsefulCoreView,
  isWorthReading,
  pickDigestItems,
  sortByReaderPriority,
} from '@/lib/feed-quality';
import { sources } from '@/lib/sources';
import { createClient } from '@/lib/supabase/client';

const MUTED_STORAGE_KEY = 'muted-source-ids';
const VIEW_MODE_STORAGE_KEY = 'feed-view-all';

function readSubscribedCategories(metadata: Record<string, unknown> | undefined): string[] {
  const value = metadata?.subscribedCategories;
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is string => typeof entry === 'string');
}

interface LastIngestApi {
  startedAt: string;
  finishedAt: string | null;
  inserted: number;
  sourcesAttempted: number;
  durationMs: number | null;
  error: string | null;
}

export default function Home() {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [displayLimit, setDisplayLimit] = useState(500);
  const [lastIngest, setLastIngest] = useState<LastIngestApi | null>(null);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [mutedSources, setMutedSources] = useState<string[]>([]);
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [showAllItems, setShowAllItems] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [subscribedCategories, setSubscribedCategories] = useState<string[]>([]);
  const [useSubscriptionDefault, setUseSubscriptionDefault] = useState(true);
  const [showSourceHealth, setShowSourceHealth] = useState(false);
  const [userLoggedIn, setUserLoggedIn] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('source-favorites');
    if (saved) setFavorites(JSON.parse(saved));
    const muted = localStorage.getItem(MUTED_STORAGE_KEY);
    if (muted) setMutedSources(JSON.parse(muted));
    setShowAllItems(localStorage.getItem(VIEW_MODE_STORAGE_KEY) === '1');
  }, []);

  useEffect(() => {
    localStorage.setItem('source-favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem(MUTED_STORAGE_KEY, JSON.stringify(mutedSources));
  }, [mutedSources]);

  useEffect(() => {
    localStorage.setItem(VIEW_MODE_STORAGE_KEY, showAllItems ? '1' : '0');
  }, [showAllItems]);

  useEffect(() => {
    async function loadFeeds() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch('/api/feeds', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setItems(data.items || []);
        setFetchedAt(data.fetchedAt || null);
        setAiEnabled(!!data.aiEnabled);
        setDisplayLimit(data.displayLimit ?? 500);
        setLastIngest(data.lastIngest ?? null);
      } catch (err) {
        console.error(err);
        setError('加载信源失败，请稍后刷新重试。');
      } finally {
        setLoading(false);
      }
    }
    loadFeeds();
  }, []);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return;
    }

    const supabase = createClient();

    const applyUser = (metadata: Record<string, unknown> | undefined, loggedIn: boolean) => {
      setUserLoggedIn(loggedIn);
      const next = readSubscribedCategories(metadata);
      setSubscribedCategories(next);
      setUseSubscriptionDefault(next.length > 0);
      setSelectedCategory(null);
    };

    supabase.auth.getUser().then(({ data: { user } }) => {
      applyUser(user?.user_metadata, !!user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      applyUser(u?.user_metadata, !!u);
    });

    return () => subscription.unsubscribe();
  }, []);

  const categories = useMemo(() => {
    const present = new Set(items.map((item) => item.category));
    const known = CATEGORY_ORDER.filter((category) => present.has(category));
    const extra = orderedCategories([...present].filter((category) => !CATEGORY_ORDER.includes(category as typeof CATEGORY_ORDER[number])));
    return [...known, ...extra];
  }, [items]);

  const sourceHealth = useMemo(() => deriveSourceHealth(sources, items), [items]);
  const emptySources = useMemo(() => missingSources(sourceHealth), [sourceHealth]);

  const baseFiltered = useMemo(() => {
    return items.filter((item) => {
      if (mutedSources.includes(item.sourceId)) return false;
      const matchesSearch = itemMatchesSearch(item, search);
      const matchesCategory = selectedCategory
        ? item.category === selectedCategory
        : !(useSubscriptionDefault && subscribedCategories.length > 0) ||
          subscribedCategories.includes(item.category);
      const matchesFav = !showOnlyFavorites || favorites.includes(item.sourceId);
      return matchesSearch && matchesCategory && matchesFav;
    });
  }, [items, search, selectedCategory, showOnlyFavorites, favorites, subscribedCategories, useSubscriptionDefault, mutedSources]);

  const filtered = useMemo(() => {
    const list = showAllItems ? baseFiltered : baseFiltered.filter(isWorthReading);
    return sortByReaderPriority(list);
  }, [baseFiltered, showAllItems]);

  const digestItems = useMemo(() => pickDigestItems(baseFiltered), [baseFiltered]);

  const sections = useMemo(
    () => groupByCategory(filtered, new Set(expandedCategories)),
    [filtered, expandedCategories]
  );

  const toggleFavorite = (sourceId: string) => {
    setFavorites((prev) =>
      prev.includes(sourceId) ? prev.filter((f) => f !== sourceId) : [...prev, sourceId]
    );
  };

  const toggleMuteSource = (sourceId: string) => {
    setMutedSources((prev) =>
      prev.includes(sourceId) ? prev.filter((id) => id !== sourceId) : [...prev, sourceId]
    );
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleString('zh-CN', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const dataAsOf = lastIngest?.finishedAt || fetchedAt;

  const showingSubscriptionDefault =
    useSubscriptionDefault && subscribedCategories.length > 0 && selectedCategory === null;

  const handlePreferencesChange = useCallback((next: string[]) => {
    setSubscribedCategories(next);
    setUseSubscriptionDefault(next.length > 0);
    setSelectedCategory(null);
  }, []);

  const renderCard = (item: FeedItem, key: string) => {
    const snippet = cleanSnippet(item.contentSnippet);
    const coreView = cleanCoreView(item.coreView);
    const titleOnly = isTitleOnlyItem(item);
    const usefulCore = hasUsefulCoreView(item);
    const showCoreView = !!coreView && usefulCore;
    const favorited = favorites.includes(item.sourceId);
    const muted = mutedSources.includes(item.sourceId);

    return (
      <md-card
        key={key}
        className={titleOnly && !showCoreView ? 'feed-card feed-card-compact' : 'feed-card'}
      >
        {showCoreView && <div className="core-view">{coreView}</div>}

        <div slot="headline" className="card-headline">
          <span
            className={
              showCoreView ? 'card-title card-title-secondary' : 'card-title'
            }
          >
            {item.title}
          </span>
          <div className="card-headline-actions">
            <button
              type="button"
              className={`favorite-btn ${favorited ? 'favorite-btn-on' : ''}`}
              onClick={() => toggleFavorite(item.sourceId)}
              aria-label={favorited ? '取消收藏来源' : '收藏来源'}
            >
              {favorited ? '★' : '☆'}
            </button>
          </div>
        </div>

        <div slot="subhead" className="card-meta">
          <span>
            {item.sourceName} · {item.category} · {item.language === 'zh' ? '中文' : 'EN'}
          </span>
          {item.pubDate && <span>{formatDate(item.pubDate)}</span>}
          {item.aiGenerated && <span className="ai-badge">AI</span>}
        </div>

        {!titleOnly && snippet && (
          <div className="card-snippet">
            {snippet.slice(0, 140)}
            {snippet.length > 140 ? '…' : ''}
          </div>
        )}

        <div slot="actions" className="card-actions">
          <md-text-button href={item.link} target="_blank" rel="noopener noreferrer">
            阅读原文
          </md-text-button>
          <button
            type="button"
            className="btn btn-outline btn-small"
            onClick={() => toggleMuteSource(item.sourceId)}
          >
            {muted ? '已屏蔽来源' : '屏蔽来源'}
          </button>
        </div>
      </md-card>
    );
  };

  return (
    <main className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="md-typescale-headline-medium" style={{ margin: 0 }}>一手信源仪表盘</h1>
          <p className="page-kicker">多方向实时一手新闻 · 核心观点提炼 · 原始链接</p>
        </div>
        <AuthButton />
      </div>

      <SubscriptionPanel onPreferencesChange={handlePreferencesChange} />

      {!userLoggedIn && (
        <p className="source-health">登录后可保存订阅方向，默认只看你关心的分类。</p>
      )}

      <p className="status-line">
        {loading
          ? '正在加载已入库信源…'
          : dataAsOf
          ? `数据截至：${new Date(dataAsOf).toLocaleString('zh-CN')} · 展示最近 ${displayLimit} 条 · 当前 ${filtered.length} 条${showAllItems ? '（全部）' : '（值得看）'}${aiEnabled ? ' · AI 提炼已启用' : ''}`
          : '信源已接入'}
      </p>

      {lastIngest?.inserted != null && !loading && (
        <p className="status-line">
          上次入库：写入 {lastIngest.inserted} 条
          {lastIngest.error ? ` · 异常：${lastIngest.error}` : ''}
        </p>
      )}

      {!loading && emptySources.length > 0 && (
        <div className="source-health-block">
          <button
            type="button"
            className="subscription-toggle"
            onClick={() => setShowSourceHealth((v) => !v)}
            aria-expanded={showSourceHealth}
          >
            {showSourceHealth ? '▼' : '▶'} 信源状态（{emptySources.length} 个源暂无条目）
          </button>
          {showSourceHealth && (
            <p className="source-health">暂无条目：{emptySources.map((source) => source.name).join('、')}</p>
          )}
        </div>
      )}

      {showingSubscriptionDefault && (
        <p className="source-health">已按订阅方向显示：{subscribedCategories.join('、')}</p>
      )}

      {mutedSources.length > 0 && (
        <p className="source-health">
          已屏蔽 {mutedSources.length} 个来源。
          <button type="button" className="btn-inline" onClick={() => setMutedSources([])}>
            全部恢复
          </button>
        </p>
      )}

      {error && <p className="error-text">{error}</p>}

      <div className="toolbar">
        <label htmlFor="search" style={{ position: 'absolute', left: '-9999px' }}>搜索新闻</label>
        <input
          id="search"
          className="search-input"
          type="search"
          placeholder="搜索标题、来源、分类或核心观点..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="搜索新闻"
        />

        <button
          type="button"
          className={`btn ${!showAllItems ? 'btn-filled' : 'btn-outline'}`}
          onClick={() => setShowAllItems(false)}
          aria-pressed={!showAllItems}
        >
          值得看
        </button>
        <button
          type="button"
          className={`btn ${showAllItems ? 'btn-filled' : 'btn-outline'}`}
          onClick={() => setShowAllItems(true)}
          aria-pressed={showAllItems}
        >
          全部条目
        </button>

        <button
          type="button"
          className={`btn ${showOnlyFavorites ? 'btn-filled' : 'btn-outline'}`}
          onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
          aria-pressed={showOnlyFavorites}
        >
          {showOnlyFavorites ? '只看收藏来源' : '收藏筛选'}
        </button>

        <div className="chip-row">
          <button
            type="button"
            className={`chip ${selectedCategory === null && !showingSubscriptionDefault ? 'chip-active' : ''}`}
            onClick={() => {
              setSelectedCategory(null);
              setUseSubscriptionDefault(false);
            }}
          >
            全部
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${selectedCategory === cat ? 'chip-active' : ''}`}
              onClick={() => {
                setSelectedCategory(selectedCategory === cat ? null : cat);
                setUseSubscriptionDefault(false);
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading && <p>加载中，请稍候...</p>}

      {!loading && !showAllItems && filtered.length === 0 && baseFiltered.length > 0 && (
        <p>没有符合「值得看」的条目，可切换到「全部条目」。</p>
      )}

      {!loading && filtered.length === 0 && baseFiltered.length === 0 && (
        <p>没有匹配的新闻条目。</p>
      )}

      {!loading && digestItems.length > 0 && !selectedCategory && search === '' && (
        <section className="category-section digest-section">
          <div className="category-heading">
            <h2>今日精选</h2>
            <span className="status-line">{digestItems.length} 条</span>
          </div>
          <div className="card-grid">
            {digestItems.map((item, idx) =>
              renderCard(item, `digest-${item.sourceId}-${idx}-${item.link}`)
            )}
          </div>
        </section>
      )}

      {sections.map((section) => {
        const visibleItems = section.items.slice(0, section.visibleCount);
        const hiddenCount = section.items.length - visibleItems.length;
        const expanded = expandedCategories.includes(section.category);
        return (
          <section key={section.category} className="category-section">
            <div className="category-heading">
              <h2>{section.category}</h2>
              <span className="status-line">{section.items.length} 条</span>
            </div>
            <div className="card-grid">
              {visibleItems.map((item, idx) =>
                renderCard(item, `${item.sourceId}-${idx}-${item.link}`)
              )}
            </div>
            {hiddenCount > 0 && (
              <div className="expand-row">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() =>
                    setExpandedCategories((prev) =>
                      expanded
                        ? prev.filter((c) => c !== section.category)
                        : [...prev, section.category]
                    )
                  }
                >
                  {expanded ? '收起' : `展开其余 ${hiddenCount} 条`}
                </button>
              </div>
            )}
          </section>
        );
      })}
    </main>
  );
}