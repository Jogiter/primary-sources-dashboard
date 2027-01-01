# 优化方向汇总

本文档汇总 2026-12-26 对本地仪表盘的阅读体验评估，以及当天落地的优化。评估对象是 `http://localhost:3000/`。

仓库：https://github.com/Jogiter/primary-sources-dashboard  
线上地址：https://primary-sources-dashboard.vercel.app  
最后更新：2027-01-01（严默认首页、今日精选、入库第三批精简版）

## 已选定的首页形态

默认首页采用 **按方向分组的今日简报**。读者先按 `AI一手`、`国际通讯社`、`中国官方`、`投资市场`、`科技开发者` 扫核心观点，再决定是否展开该组其余条目。

## 2026-12-26 已完成

1. **阅读列表重排。** `app/page.tsx` 把核心观点放在标题上方，并按方向分组。每组默认先显示 4 条，其余用展开按钮打开。
2. **视觉 token 和控件。** `app/globals.css` 补齐 `--md-sys-color-surface-container`、`--md-sys-color-primary-container`、`--md-sys-color-outline`、`--md-sys-color-outline-variant`。搜索、筛选、登录共用同一套按钮和间距。浅色和深色都保留。
3. **卡片降噪。** `lib/briefing.ts` 去掉 Hacker News 的 `Article URL` / `Comments URL` 摘要。标题型条目缩短展示。AI 徽章与日期分开。
4. **信源健康度。** 首页根据配置信源和当前 `/api/feeds` 结果，列出本次没有条目的来源。Yahoo Finance 改到 `feeds.finance.yahoo.com` 头条 RSS。arXiv 改到 `export.arxiv.org/rss/cs.AI`。Meta AI 的 Google News 窗口从 7 天改为 14 天。入库仍要等下一次 cron。`/api/feeds` 继续只返回最近 5 天。
5. **提炼质量。** cron 路径在摘要清洗后短于 100 字、且已配置 `DEEPSEEK_API_KEY` 时，先调用 `fetchArticleText()`，并发上限 3。无 Key、抓取失败或模型失败时，仍走本地规则。
6. **登录后的个人流。** 已保存 `subscribedCategories` 时，首页默认只显示这些方向。点「全部」可看全部。未登录阅读不受影响。日报邮件仍未发送。

分组、摘要清洗和信源健康度都放在 `lib/briefing.ts` 的纯函数里。

## 仍待观察

- 改 RSS 地址后，首页要等 cron 写入新条目，Yahoo Finance 和 arXiv 才会出现在当前结果里。
- Meta AI 在评估当天，`ai.meta.com` 最近 5 天没有可展示帖子。窗口放宽后，若仍无 5 天内条目，健康度提示会继续列出 Meta AI。
- 收藏仍作用在来源，不在单条新闻。
- 部分核心观点仍会写「不值得细看」。第一批入库规则见 `docs/source-quality-optimization.md`；新规则只影响下次 cron 写入，旧的 5 天库存不会立刻消失。

## 建议暂缓

- 先不要加更多信源、图表、复杂动画或新 UI 库。
- 先不要做个人仪表盘自定义。
- 日报邮件继续后置。

## 相关文件

- 首页：`app/page.tsx`
- 简报辅助函数：`lib/briefing.ts`
- 全局样式：`app/globals.css`
- 抓取与提炼：`lib/feeds.ts`
- 入库过滤与限额：`lib/ingest.ts`
- 信源配置：`lib/sources.ts`
- 订阅面板：`components/SubscriptionPanel.tsx`
- 代办事项：`docs/todos.md`
- 信息质量优化方案：`docs/source-quality-optimization.md`
