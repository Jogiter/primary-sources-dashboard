'use client';

import { useState, useEffect, useMemo } from 'react';
import { sources, Source } from '@/lib/sources';

export default function Home() {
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

  const categories = useMemo(() => {
    const cats = new Set(sources.map(s => s.category));
    return Array.from(cats);
  }, []);

  const filtered = useMemo(() => {
    return sources.filter(s => {
      const matchesSearch = !search || 
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.category.toLowerCase().includes(search.toLowerCase()) ||
        (s.description && s.description.toLowerCase().includes(search.toLowerCase()));
      const matchesCategory = !selectedCategory || s.category === selectedCategory;
      const matchesFav = !showOnlyFavorites || favorites.includes(s.id);
      return matchesSearch && matchesCategory && matchesFav;
    });
  }, [search, selectedCategory, showOnlyFavorites, favorites]);

  const toggleFavorite = (id: string) => {
    setFavorites(prev => 
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  const grouped = useMemo(() => {
    const groups: Record<string, Source[]> = {};
    filtered.forEach(s => {
      if (!groups[s.category]) groups[s.category] = [];
      groups[s.category].push(s);
    });
    return groups;
  }, [filtered]);

  return (
    <main style={{ padding: '1rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 className="md-typescale-headline-medium">一手信源仪表盘</h1>
      <p>多方向实时一手新闻 · 核心观点提炼 · 原始链接</p>
      <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>
        当前展示扩展后的信源列表（实时抓取与 AI 提炼即将上线）。支持搜索、分类筛选与收藏。
      </p>

      <div style={{ margin: '1.5rem 0', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <label htmlFor="search" style={{ position: 'absolute', left: '-9999px' }}>搜索信源</label>
        <input
          id="search"
          type="search"
          placeholder="搜索信源名称、分类或描述..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: '8px',
            border: '1px solid #ccc',
            minWidth: '220px',
            fontSize: '1rem',
            background: 'var(--md-sys-color-surface)',
            color: 'var(--md-sys-color-on-surface)',
          }}
          aria-label="搜索信源"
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
          {showOnlyFavorites ? '只看收藏' : '收藏筛选'}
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
          {categories.map(cat => (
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

      {Object.keys(grouped).length === 0 && (
        <p>没有匹配的信源。</p>
      )}

      {Object.entries(grouped).map(([category, items]) => (
        <section key={category} style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>{category}</h2>
          <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            {items.map(item => (
              <md-card key={item.id} style={{ padding: '1rem' }}>
                <div slot="headline" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{item.name}</span>
                  <button
                    onClick={() => toggleFavorite(item.id)}
                    aria-label={favorites.includes(item.id) ? '取消收藏' : '收藏'}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '1.25rem',
                      cursor: 'pointer',
                      color: favorites.includes(item.id) ? '#e91e63' : 'inherit',
                    }}
                  >
                    {favorites.includes(item.id) ? '★' : '☆'}
                  </button>
                </div>
                <div slot="subhead">{item.language === 'zh' ? '中文' : '英文'} · {item.description || item.category}</div>
                <div style={{ margin: '0.75rem 0', fontSize: '0.9rem' }}>
                  实时条目与核心观点将在下一阶段从 RSS 抓取并 AI 提炼。
                </div>
                <div slot="actions" style={{ display: 'flex', gap: '0.5rem' }}>
                  <md-text-button href={item.url} target="_blank" rel="noopener noreferrer">查看官网</md-text-button>
                  {item.rss && (
                    <md-text-button href={item.rss} target="_blank" rel="noopener noreferrer">RSS</md-text-button>
                  )}
                </div>
              </md-card>
            ))}
          </div>
        </section>
      ))}

      <section style={{ marginTop: '2rem' }}>
        <h2>下一步：邮箱登录与订阅</h2>
        <p>即将集成魔法链接登录与方向订阅。</p>
        <md-filled-button disabled>登录 / 订阅（即将开放）</md-filled-button>
      </section>
    </main>
  );
}
