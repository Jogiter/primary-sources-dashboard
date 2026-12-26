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
import { sources } from '@/lib/sources';
import { createClient } from '@/lib/supabase/client';

function readSubscribedCategories(metadata: Record<string, unknown> | undefined): string[] {
  const value = metadata?.subscribedCategories;
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is string => typeof entry === 'string');
}

export default function Home() {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [aiEnabled, setAiEnabled] = useState(false);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [subscribedCategories, setSubscribedCategories] = useState<string[]>([]);
  const [useSubscriptionDefault, setUseSubscriptionDefault] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('source-favorites');
    if (saved) setFavorites(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('source-favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    async function loadFeeds() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch('/api/feeds');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setItems(data.items || []);
        setFetchedAt(data.fetchedAt || null);
        setAiEnabled(!!data.aiEnabled);
      } catch (err) {
        console.error(err);
        setError('抓取实时信源失败，请稍后刷新重试。');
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

    const applyUser = (metadata: Record<string, unknown> | undefined) => {
      const next = readSubscribedCategories(metadata);
      setSubscribedCategories(next);
      setUseSubscriptionDefault(next.length > 0);
      setSelectedCategory(null);
    };

    supabase.auth.getUser().then(({ data: { user } }) => {
      applyUser(user?.user_metadata);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      applyUser(session?.user?.user_metadata);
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

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = itemMatchesSearch(item, search);
      const matchesCategory = selectedCategory
        ? item.category === selectedCategory
        : !(useSubscriptionDefault && subscribedCategories.length > 0) ||
          subscribedCategories.includes(item.category);
      const matchesFav = !showOnlyFavorites || favorites.includes(item.sourceId);
      return matchesSearch && matchesCategory && matchesFav;
    });
  }, [items, search, selectedCategory, showOnlyFavorites, favorites, subscribedCategories, useSubscriptionDefault]);

  const sections = useMemo(
    () => groupByCategory(filtered, new Set(expandedCategories)),
    [filtered, expandedCategories]
  );

  const toggleFavorite = (sourceId: string) => {
    setFavorites((prev) =>
      prev.includes(sourceId) ? prev.filter((f) => f !== sourceId) : [...prev, sourceId]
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

  const showingSubscriptionDefault =
    useSubscriptionDefault && subscribedCategories.length > 0 && selectedCategory === null;

  const handlePreferencesChange = useCallback((next: string[]) => {
    setSubscribedCategories(next);
    setUseSubscriptionDefault(next.length > 0);
    setSelectedCategory(null);
  }, []);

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

      <p className="status-line">
        {loading
          ? '正在抓取实时 RSS 数据...'
          : fetchedAt
          ? `已更新：${new Date(fetchedAt).toLocaleString('zh-CN')} · 共 ${items.length} 条${aiEnabled ? ' · AI 提炼已启用' : ''}`
          : '实时信源已接入'}
      </p>

      {!loading && emptySources.length > 0 && (
        <p className="source-health">
          本次无条目：{emptySources.map((source) => source.name).join('、')}
        </p>
      )}

      {showingSubscriptionDefault && (
        <p className="source-health">已按订阅方向显示：{subscribedCategories.join('、')}</p>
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
          className={`btn ${showOnlyFavorites ? 'btn-filled' : 'btn-outline'}`}
          onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
          aria-pressed={showOnlyFavorites}
        >
          {showOnlyFavorites ? '只看收藏来源' : '收藏筛选'}
        </button>

        <div className="chip-row">
          <button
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

      {!loading && filtered.length === 0 && <p>没有匹配的新闻条目。</p>}

      {sections.map((section) => {
        const visibleItems = section.items.slice(0, section.visibleCount);
        const hiddenCount = section.items.length - visibleItems.length;
        return (
          <section key={section.category} className="category-section">
            <div className="category-heading">
              <h2>{section.category}</h2>
              <span className="status-line">{section.items.length} 条</span>
            </div>
            <div className="card-grid">
              {visibleItems.map((item, idx) => {
                const snippet = cleanSnippet(item.contentSnippet);
                const coreView = cleanCoreView(item.coreView);
                const titleOnly = isTitleOnlyItem(item);
                const favorited = favorites.includes(item.sourceId);
                return (
                  <md-card
                    key={`${item.sourceId}-${idx}-${item.link}`}
                    className={titleOnly ? 'feed-card feed-card-compact' : 'feed-card'}
                  >
                    {coreView && <div className="core-view">{coreView}</div>}

                    <div slot="headline" className="card-headline">
                      <span className={coreView ? 'card-title card-title-secondary' : 'card-title'}>
                        {item.title}
                      </span>
                      <button
                        className={`favorite-btn ${favorited ? 'favorite-btn-on' : ''}`}
                        onClick={() => toggleFavorite(item.sourceId)}
                        aria-label={favorited ? '取消收藏来源' : '收藏来源'}
                      >
                        {favorited ? '★' : '☆'}
                      </button>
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
                    </div>
                  </md-card>
                );
              })}
            </div>
            {hiddenCount > 0 && (
              <div className="expand-row">
                <button
                  className="btn btn-outline"
                  onClick={() =>
                    setExpandedCategories((prev) =>
                      prev.includes(section.category) ? prev : [...prev, section.category]
                    )
                  }
                >
                  展开其余 {hiddenCount} 条
                </button>
              </div>
            )}
          </section>
        );
      })}
    </main>
  );
}
