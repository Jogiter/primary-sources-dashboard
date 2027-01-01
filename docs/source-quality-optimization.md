# 信息质量优化方案

首页默认卡片被空标题、地方稿和重复稿占住。入库规则造成了这些噪音。先过滤，再限额，再抓出版方原文。

状态：第一批、第二批、第三批（标题去重 + stub 拦截 + Google News 标题型跳过写入）已实施。快照日期：2027-01-01。

## 问题

`GET /api/feeds` 返回 206 条。配置了 16 个源，其中 13 个有数据。

四个入库问题造成噪音。

1. `lib/feeds.ts` 每个源最多写入 20 条。BBC、Hacker News、CNBC、新华社、Reuters、AP、CGTN、中国新闻网、FT 都顶满 20 条。
2. Anthropic、Meta AI、Reuters、AP、新华社、中国新闻网、CGTN、FT 走 Google News 代理。138 条链接停在 `news.google.com`，摘要等于标题。
3. 入库不过滤。`- Anthropic`、AP 体育比分、中国新闻网地方转载、FT 剧评都能写入。
4. 摘要短于 100 字时，cron 对任意链接调用 `fetchArticleText()`。Google News 页面没有正文。模型于是写出「不值得深读」。当前有 39 条核心观点属于这类失败。

默认 20 张卡片里，11 张是 Google News 链接，12 张是标题型条目。AI一手默认 4 张全部来自 Anthropic，前 3 张标题是 `- Anthropic`。

Meta AI、Yahoo Finance、arXiv cs.AI 当前是 0 条。空源不影响首页条数。

## 对照项目给出的做法

高星信息源项目先限制每个源的条数，再丢掉跑题条目，再给出版方页面补正文，最后才写摘要。

对本站有用的事实如下。

- World Monitor 每个 feed 最多读取 5 条，并先排除 lifestyle 标题。见 [World Monitor 新闻简报方法](https://www.worldmonitor.app/docs/methodology/news-digest-and-briefing)。
- Glance 允许每个 feed 单独设 `limit`，避免高产源挤掉其他源。见 [Glance 配置说明](https://github.com/glanceapp/glance/blob/main/docs/configuration.md)。
- Miniflux 在入库前过滤。忽略的条目不保存。原文抓取要求页面与条目 URL 同站。见 [Miniflux 规则说明](https://github.com/miniflux/v2/blob/main/docs/rules.md)。
- TrendRadar 用全局排除词，并用 guid 优先于 url 去重。见 [TrendRadar README](https://github.com/sansan0/TrendRadar)。
- RSSHub 提供 `/anthropic/news` 和 `/reuters/:category/:topic?`。公共实例能否给 cron 用，尚未验证。

本轮不加信源。热榜墙、地图、embedding 聚类、全库自动摘要都不做。

## 建议改动

按下面顺序改。改完入库后，首页要等下一次 cron 写入。旧的 5 天库存不会立刻消失。

### 第一批

1. 在写入前丢掉占位标题、体育比分、天气出行、地方转载、剧评和生活方式稿。命中的条目不保存。
2. 把每源上限从 20 改为 6。截取前按发布时间排序。
3. 对 `news.google.com` 链接跳过 `fetchArticleText()`。出版方链接在摘要短于 100 字时继续抓。标题型条目的核心观点改用标题。

第一批改 `lib/feeds.ts`。需要复用标题判断时，改 `lib/briefing.ts`。

### 第二批（已实施）

- **Anthropic**：`lib/anthropic-feed.ts` 抓取 `anthropic.com/news` 列表，直链入库。
- **Reuters**：`lib/source-rss.ts` 在配置 `RSSHUB_BASE_URL` 时用 `/reuters/world`；否则改为 Google News `site:reuters.com/world`（仍无官方 RSS，直链需自建 RSSHub）。
- 占位标题：`isPlaceholderTitle()` 拦截 `- Financial Times` 等与源名一致的 Google News 空标题。

AP、FT、新华社、中国新闻网、CGTN 仍保留 Google News 代理。这些源仍受每源 6 条限制。

### 第三批

先按 guid 或规范化 URL 去重。再按标题词重叠合并国际新闻。同一事件只留一条，优先 Reuters 或 AP。先不上 embedding。

### 保持不变

首页继续按方向分组，每组先显示 4 条。

## 验收

第一批完成后，检查新写入结果。

1. 高产源不超过 6 条。
2. 默认卡片不再出现 `- Anthropic`、体育比分、剧评、「寻宝记」。
3. 新入库的 Google News 条目没有原文抓取请求。
4. 新写入的核心观点不再用「不值得深读」解释空标题。
5. 未登录阅读、分组展开、搜索、信源健康度提示仍可用。
6. 没有 `DEEPSEEK_API_KEY` 时，站点仍显示标题和本地核心观点。
7. `npm run build` 通过。

验收时区分新写入结果和尚未过期的旧条目。

## 取舍

入库过滤会误伤少数边界稿。每源 6 条可能漏掉当天更靠后的硬新闻。只抓出版方原文后，代理源继续只有标题。标题去重可能去掉另一家的不同细节。

每源 6 条来自当前 16 个源和每组先显示 4 条。World Monitor 用 5。Glance 允许按 feed 自定。

## 待确认

1. 是否先做第一批。
2. 第二批和第三批是否等第一批验收后再做。
3. 每源上限用 6、5，还是按源分别设置。
4. 第一批过滤是否覆盖上文五类，还是先只丢占位标题。
5. 标题型条目的核心观点是否改为标题本身。
6. 旧库存是等 5 天过期，还是下次 cron 按新规则清理。
7. 换源时是否允许试用公共 RSSHub。
8. 国际新闻去重时是否固定优先保留 Reuters 或 AP。
9. 实施后是否同步更新 `docs/todos.md` 和 `docs/optimization-directions.md`。
