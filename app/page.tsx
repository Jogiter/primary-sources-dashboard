'use client';

import { useState, useEffect, useMemo } from 'react';
import AuthButton from '@/components/AuthButton';
import SubscriptionPanel from '@/components/SubscriptionPanel';

interface FeedItem {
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

  const categories = useMemo(() => {
    const cats = new Set(items.map((i) => i.category));
    return Array.from(cats).sort();
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        !search ||
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.sourceName.toLowerCase().includes(search.toLowerCase()) ||
        item.category.toLowerCase().includes(search.toLowerCase()) ||
        item.contentSnippet.toLowerCase().includes(search.toLowerCase()) ||
        (item.coreView && item.coreView.toLowerCase().includes(search.toLowerCase()));
      const matchesCategory = !selectedCategory || item.category === selectedCategory;
      const matchesFav = !showOnlyFavorites || favorites.includes(item.sourceId);
      return matchesSearch && matchesCategory && matchesFav;
    });
  }, [items, search, selectedCategory, showOnlyFavorites, favorites]);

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

  return (
    <main style={{ padding: '1rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
        <div>
          <h1 className="md-typescale-headline-medium" style={{ margin: 0 }}>一手信源仪表盘</h1>
          <p style={{ margin: '0.25rem 0 0' }}>多方向实时一手新闻 · 核心观点提炼 · 原始链接</p>
        </div>
        <AuthButton />
      </div>

      <SubscriptionPanel />

      <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>
        {loading
          ? '正在抓取实时 RSS 数据...'
          : fetchedAt
          ? `已更新：${new Date(fetchedAt).toLocaleString('zh-CN')} · 共 ${items.length} 条${aiEnabled ? ' · AI 提炼已启用' : ''}`
          : '实时信源已接入'}
      </p>

      {error && (
        <p style={{ color: '#d32f2f', margin: '1rem 0' }}>{error}</p>
      )}

      <div style={{ margin: '1.5rem 0', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <label htmlFor="search" style={{ position: 'absolute', left: '-9999px' }}>搜索新闻</label>
        <input
          id="search"
          type="search"
          placeholder="搜索标题、来源、分类或核心观点..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: '8px',
            border: '1px solid #ccc',
            minWidth: '220px',
            fontSize: '1rem',
            background: 'var(--md-sys-color-surface)',
            color: 'var(--md-sys-color-on-surface)',
          }}
          aria-label="搜索新闻"
        />

        <button
          onClick={() => setShowOnlyFavorites(!showOnlyFavorites)}
          style={{
            padding: '0.5rem 1rem',
            borderRadius: '20px',
            border: '1px solid var(--md-sys-color-primary)',
            background: showOnlyFavorites ? 'var(--md-sys-color-primary)' : 'transparent',
            color: showOnlyFavorites ? 'var(--md-sys-color-on-primary)' : 'var(--md-sys-color-primary)',
            cursor: 'pointer',
          }}
          aria-pressed={showOnlyFavorites}
        >
          {showOnlyFavorites ? '只看收藏来源' : '收藏筛选'}
        </button>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            onClick={() => setSelectedCategory(null)}
            style={{
              padding: '0.4rem 0.8rem',
              borderRadius: '16px',
              border: '1px solid #aaa',
              background: selectedCategory === null ? 'var(--md-sys-color-primary)' : 'transparent',
              color: selectedCategory === null ? 'var(--md-sys-color-on-primary)' : 'inherit',
              cursor: 'pointer',
            }}
          >
            全部
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
              style={{
                padding: '0.4rem 0.8rem',
                borderRadius: '16px',
                border: '1px solid #aaa',
                background: selectedCategory === cat ? 'var(--md-sys-color-primary)' : 'transparent',
                color: selectedCategory === cat ? 'var(--md-sys-color-on-primary)' : 'inherit',
                cursor: 'pointer',
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading && <p>加载中，请稍候...</p>}

      {!loading && filtered.length === 0 && <p>没有匹配的新闻条目。</p>}

      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
        {filtered.map((item, idx) => (
          <md-card key={`${item.sourceId}-${idx}-${item.link}`} style={{ padding: '1rem' }}>
            <div slot="headline" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
              <span style={{ fontWeight: 500 }}>{item.title}</span>
              <button
                onClick={() => toggleFavorite(item.sourceId)}
                aria-label={favorites.includes(item.sourceId) ? '取消收藏来源' : '收藏来源'}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.25rem',
                  cursor: 'pointer',
                  color: favorites.includes(item.sourceId) ? '#e91e63' : 'inherit',
                  flexShrink: 0,
                }}
              >
                {favorites.includes(item.sourceId) ? '★' : '☆'}
              </button>
            </div>
            <div slot="subhead" style={{ marginTop: '0.25rem', fontSize: '0.85rem', opacity: 0.85 }}>
              {item.sourceName} · {item.category} · {item.language === 'zh' ? '中文' : 'EN'}
              {item.pubDate && ` · ${formatDate(item.pubDate)}`}
              {item.aiGenerated && (
                <span style={{ marginLeft: '0.4rem', padding: '0.1rem 0.4rem', borderRadius: '4px', background: 'var(--md-sys-color-primary-container)', fontSize: '0.7rem' }}>
                  AI
                </span>
              )}
            </div>

            {item.coreView && (
              <div
                style={{
                  margin: '0.75rem 0',
                  padding: '0.6rem 0.75rem',
                  background: 'var(--md-sys-color-surface-container)',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  lineHeight: 1.45,
                  borderLeft: '3px solid var(--md-sys-color-primary)',
                }}
              >
                {item.coreView}
              </div>
            )}

            {item.contentSnippet && (
              <div style={{ margin: '0.5rem 0', fontSize: '0.85rem', opacity: 0.75, lineHeight: 1.4 }}>
                {item.contentSnippet.slice(0, 140)}{item.contentSnippet.length > 140 ? '…' : ''}
              </div>
            )}

            <div slot="actions" style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <md-text-button href={item.link} target="_blank" rel="noopener noreferrer">
                阅读原文
              </md-text-button>
            </div>
          </md-card>
        ))}
      </div>
    </main>
  );
}
