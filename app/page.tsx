'use client';

import { useEffect } from 'react';

export default function Home() {
  useEffect(() => {
    // Ensure Material Web components are available
    if (typeof window !== 'undefined') {
      import('@material/web/all.js').catch(console.error);
    }
  }, []);

  const sampleSources = [
    { category: 'AI一手', title: 'OpenAI News', core: ['新模型发布更新', '安全研究进展'], link: 'https://openai.com/news', source: 'OpenAI' },
    { category: '国际通讯社', title: 'Reuters Top', core: ['全球事件实时报道', '金融与地缘'], link: 'https://www.reuters.com', source: 'Reuters' },
    { category: 'AI一手', title: 'DeepMind Blog', core: ['研究突破', 'Gemini 更新'], link: 'https://deepmind.google', source: 'Google' },
  ];

  return (
    <main style={{ padding: '1rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 className="md-typescale-headline-medium">一手信源仪表盘</h1>
      <p>多方向实时一手新闻 · 核心观点提炼 · 原始链接</p>
      
      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', marginTop: '1.5rem' }}>
        {sampleSources.map((item, i) => (
          <md-card key={i} style={{ padding: '1rem' }}>
            <div slot="headline">{item.title}</div>
            <div slot="subhead">{item.category} · {item.source}</div>
            <div style={{ margin: '0.75rem 0' }}>
              <strong>核心观点：</strong>
              <ul style={{ margin: '0.25rem 0', paddingLeft: '1.2rem' }}>
                {item.core.map((c, j) => <li key={j}>{c}</li>)}
              </ul>
            </div>
            <div slot="actions">
              <md-text-button href={item.link} target="_blank" rel="noopener">查看信源</md-text-button>
            </div>
          </md-card>
        ))}
      </div>

      <section style={{ marginTop: '2rem' }}>
        <h2>下一步：邮箱登录与订阅</h2>
        <p>即将集成魔法链接登录与方向订阅。</p>
        <md-filled-button> 登录 / 订阅（即将开放） </md-filled-button>
      </section>
    </main>
  );
}
