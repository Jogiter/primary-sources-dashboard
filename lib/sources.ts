export interface Source {
  id: string;
  name: string;
  category: string;
  rss?: string;
  url: string;
  language: 'en' | 'zh';
  description?: string;
}

export const sources: Source[] = [
  // AI一手
  {
    id: 'openai',
    name: 'OpenAI News',
    category: 'AI一手',
    rss: 'https://openai.com/news/rss.xml',
    url: 'https://openai.com/news',
    language: 'en',
    description: 'OpenAI 官方新闻与研究更新',
  },
  {
    id: 'deepmind',
    name: 'Google DeepMind',
    category: 'AI一手',
    rss: 'https://deepmind.google/blog/rss.xml',
    url: 'https://deepmind.google',
    language: 'en',
    description: 'DeepMind 研究与产品更新',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    category: 'AI一手',
    rss: 'https://news.google.com/rss/search?q=when:7d+site:anthropic.com&hl=en-US&gl=US&ceid=US:en',
    url: 'https://www.anthropic.com/news',
    language: 'en',
    description: 'Anthropic 官方新闻（Google News 代理）',
  },
  {
    id: 'meta-ai',
    name: 'Meta AI',
    category: 'AI一手',
    rss: 'https://news.google.com/rss/search?q=when:14d+site:ai.meta.com&hl=en-US&gl=US&ceid=US:en',
    url: 'https://ai.meta.com',
    language: 'en',
    description: 'Meta AI 研究与更新',
  },

  // 国际通讯社
  {
    id: 'reuters',
    name: 'Reuters',
    category: '国际通讯社',
    rss: 'https://news.google.com/rss/search?q=when:24h+site:reuters.com&hl=en-US&gl=US&ceid=US:en',
    url: 'https://www.reuters.com',
    language: 'en',
    description: '路透社（Google News 代理）',
  },
  {
    id: 'ap',
    name: 'Associated Press',
    category: '国际通讯社',
    rss: 'https://news.google.com/rss/search?q=when:24h+site:apnews.com&hl=en-US&gl=US&ceid=US:en',
    url: 'https://apnews.com',
    language: 'en',
    description: '美联社 AP',
  },
  {
    id: 'bbc',
    name: 'BBC News',
    category: '国际通讯社',
    rss: 'https://feeds.bbci.co.uk/news/rss.xml',
    url: 'https://www.bbc.com/news',
    language: 'en',
    description: 'BBC 官方新闻 RSS',
  },

  // 中国官方
  {
    id: 'xinhua',
    name: '新华社',
    category: '中国官方',
    rss: 'https://news.google.com/rss/search?q=when:24h+site:news.cn+OR+site:xinhuanet.com&hl=zh-CN&gl=CN&ceid=CN:zh-Hans',
    url: 'https://www.news.cn',
    language: 'zh',
    description: '新华社（Google News 代理）',
  },
  {
    id: 'chinanews',
    name: '中国新闻网',
    category: '中国官方',
    rss: 'https://news.google.com/rss/search?q=when:24h+site:chinanews.com.cn&hl=zh-CN&gl=CN&ceid=CN:zh-Hans',
    url: 'https://www.chinanews.com.cn',
    language: 'zh',
    description: '中国新闻网',
  },
  {
    id: 'cgtn',
    name: 'CGTN',
    category: '中国官方',
    rss: 'https://news.google.com/rss/search?q=when:24h+site:cgtn.com&hl=en-US&gl=US&ceid=US:en',
    url: 'https://www.cgtn.com',
    language: 'en',
    description: 'CGTN 英文中国视角',
  },

  // 投资市场
  {
    id: 'cnbc',
    name: 'CNBC',
    category: '投资市场',
    rss: 'https://www.cnbc.com/id/100003114/device/rss/rss.html',
    url: 'https://www.cnbc.com',
    language: 'en',
    description: 'CNBC 财经新闻',
  },
  {
    id: 'yahoo-finance',
    name: 'Yahoo Finance',
    category: '投资市场',
    rss: 'https://feeds.finance.yahoo.com/rss/2.0/headline?s=^GSPC&region=US&lang=en-US',
    url: 'https://finance.yahoo.com',
    language: 'en',
    description: 'Yahoo Finance 新闻',
  },
  {
    id: 'ft',
    name: 'Financial Times',
    category: '投资市场',
    rss: 'https://news.google.com/rss/search?q=when:24h+site:ft.com&hl=en-US&gl=US&ceid=US:en',
    url: 'https://www.ft.com',
    language: 'en',
    description: '金融时报（Google News 代理）',
  },

  // 科技开发者
  {
    id: 'hackernews',
    name: 'Hacker News',
    category: '科技开发者',
    rss: 'https://hnrss.org/frontpage',
    url: 'https://news.ycombinator.com',
    language: 'en',
    description: 'HN 首页热门',
  },
  {
    id: 'arxiv-cs-ai',
    name: 'arXiv cs.AI',
    category: '科技开发者',
    rss: 'https://export.arxiv.org/rss/cs.AI',
    url: 'https://arxiv.org/list/cs.AI/recent',
    language: 'en',
    description: 'arXiv 人工智能论文',
  },
  {
    id: 'github-blog',
    name: 'GitHub Blog',
    category: '科技开发者',
    rss: 'https://github.blog/feed/',
    url: 'https://github.blog',
    language: 'en',
    description: 'GitHub 官方博客',
  },
];
