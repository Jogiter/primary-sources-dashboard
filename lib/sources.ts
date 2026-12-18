export interface Source {
  id: string;
  name: string;
  category: string;
  rss?: string;
  url: string;
  language: 'en' | 'zh';
}

export const sources: Source[] = [
  {
    id: 'openai',
    name: 'OpenAI News',
    category: 'AI一手',
    rss: 'https://openai.com/news/rss.xml',
    url: 'https://openai.com/news',
    language: 'en',
  },
  {
    id: 'deepmind',
    name: 'Google DeepMind',
    category: 'AI一手',
    rss: 'https://deepmind.google/blog/rss.xml',
    url: 'https://deepmind.google',
    language: 'en',
  },
  {
    id: 'reuters',
    name: 'Reuters',
    category: '国际通讯社',
    rss: 'https://news.google.com/rss/search?q=when:24h+site:reuters.com&ceid=US:en&hl=en-US&gl=US',
    url: 'https://www.reuters.com',
    language: 'en',
  },
  // 更多信源可在此扩展
];
