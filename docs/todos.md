# 一手信源仪表盘 — 代办事项

仓库：https://github.com/Jogiter/primary-sources-dashboard  
线上地址：https://primary-sources-dashboard.vercel.app  
最后更新：2027-01-01（严默认首页 + 入库去重 + ingest_runs）

## 项目概述

多方向实时一手新闻聚合站点，能同时展示不同来源与方向的信源，提炼核心观点，并提供原始链接。

- 遵循 Google Modern Web Guidance
- 使用 Material Design 3（@material/web）
- 支持邮箱登录与订阅

## 当前状态（已完成）

- [x] 创建 GitHub 仓库
- [x] Next.js + TypeScript 骨架
- [x] Material Design 3 Web Components 集成（基础卡片展示）
- [x] 示例仪表盘页面（多方向信源卡片 + 核心观点示例）
- [x] 初始信源配置 `lib/sources.ts`
- [x] Vercel 关联与生产部署成功
- [x] 构建类型修复与线上可访问
- [x] **真实 RSS / 数据抓取管道**（API Route `/api/feeds` + 前端实时渲染）
- [x] **核心观点提炼**（支持 DeepSeek Flash 真实文章阅读提炼 + 本地降级，大白话中文）
- [x] **邮箱登录**（Supabase Auth 魔法链接，环境变量已由用户配置）
- [x] **订阅功能**（登录用户可选择方向并保存偏好；日报偏好已存，邮件发送待接入）
- [x] **定时抓取架构**（GitHub Actions 每 2 小时调用 `/api/cron/fetch-feeds` + Supabase 存储，保留 5 天）
- [x] **本地构建修复**：处理缺失环境变量的优雅降级（`.env.example` + 条件检查），`npm run build` 现已成功通过
- [x] **新增 `.gitignore`**：忽略 `node_modules/`、`.next/`、`.env*`（保留 `.env.example`）、`.vercel`、`next-env.d.ts` 等本地与构建产物
- [x] **修复 themeColor 警告**：将 `themeColor` 从 `metadata` 移到 `viewport` 导出，消除 Next.js 控制台警告
- [x] **修复 favicon 404**：新增 `app/favicon.ico`，避免访问首页时浏览器请求 `/favicon.ico` 返回 404 并写入控制台 error
- [x] **首页改为按方向分组的今日简报**：核心观点置于标题之上；按 `AI一手`、`国际通讯社`、`中国官方`、`投资市场`、`科技开发者` 分组；每组先显示有限条目，可展开其余
- [x] **补齐 Material token 并统一控件样式**：定义 surface-container、primary-container、outline、outline-variant；搜索、筛选、登录共用同一套间距和按钮
- [x] **卡片降噪**：去掉 Hacker News 的 Article URL / Comments URL 摘要；标题型条目缩短展示；AI 徽章与日期分开
- [x] **信源健康度**：状态行附近列出当前结果里没有条目的来源；Yahoo Finance 与 arXiv RSS 已改到可解析地址；Meta AI 查询窗口改为 14 天
- [x] **短摘要再抓原文**：cron 在摘要过短且已配置 `DEEPSEEK_API_KEY` 时调用 `fetchArticleText()`，并发上限 3；无 Key 或失败时仍走本地降级
- [x] **登录后默认订阅流**：已保存 `subscribedCategories` 时，首页默认只显示这些方向；未登录仍可阅读全部
- [x] **第一批入库质量**：`lib/ingest.ts` 在写入前丢掉占位标题、体育比分、天气出行、地方转载、剧评和生活方式稿；每源按发布时间取 6 条；`news.google.com` 链接不抓原文；标题型条目的核心观点改用标题。旧的 5 天库存要等过期或下次 cron 写入后才会变化
- [x] **第二批换源（Anthropic + Reuters）**：Anthropic 改为 `lib/anthropic-feed.ts` 抓取官网列表直链；Reuters 默认 Google News `reuters.com/world`，可选 `RSSHUB_BASE_URL` 走自建 RSSHub。占位标题规则覆盖 `- Financial Times` 等 Google News 格式
- [x] **第三批入库（精简）**：标题规范化去重（72h、优先 Reuters/AP）；agency stub 拦截；Google News 标题型且无 AI 的不写入；`lib/dedup.ts`、`lib/feed-quality.ts`
- [x] **严默认首页**：「值得看」/「全部条目」；今日精选；屏蔽来源；每方向最多 20 条；展开/收起；信源状态折叠
- [x] **Cron 可观测**：`fetch-feeds` 等待入库结束并返回 `inserted`；`ingest_runs` 表（见 `docs/create-ingest-runs.sql`）

## 待办事项

### 优先级高

- [ ] **启用 GitHub Actions 定时抓取**
  - 在仓库 Settings → Secrets and variables → Actions 添加 Secret：`CRON_SECRET`
  - 值必须与 Vercel 环境变量中的 `CRON_SECRET` 完全一致
  - 添加后可在 Actions 页面手动运行测试，或等待每 2 小时自动触发
  - 相关文件：`.github/workflows/fetch-feeds.yml`、`docs/create-feed-items.sql`

- [ ] **在 Supabase 执行表创建 SQL**
  - 在 Supabase SQL Editor 运行 `docs/create-feed-items.sql`（若尚未执行）
  - 运行 `docs/create-ingest-runs.sql` 以启用「上次入库」与 cron 历史
  - 确认 `feed_items` 表已建立（含唯一约束与索引）

- [x] **真实 RSS / 数据抓取管道**
  - 实现服务端或 API Route 定时/按需拉取 `lib/sources.ts` 中的 RSS
  - 解析并缓存最新条目（10 分钟 revalidate）
  - 前端从实时数据渲染（替换当前静态示例）

- [x] **核心观点提炼**
  - cron 写入时，摘要过短且已配置 Key 则先抓原文，再交给 DeepSeek Flash
  - 无 `DEEPSEEK_API_KEY` 或调用失败时自动降级到本地规则提炼
  - `/api/feeds` 读取已入库结果
  - 前端卡片显示 AI 标记

- [x] **邮箱登录**
  - 集成魔法链接（Magic Link）登录（Supabase Auth）
  - 环境变量已由用户配置（`NEXT_PUBLIC_SUPABASE_URL` 与 `NEXT_PUBLIC_SUPABASE_ANON_KEY`）
  - 登录态可用于保存用户偏好

- [x] **订阅功能**
  - 登录用户可选择关注方向（存入 Supabase user_metadata）
  - 日报偏好已保存（邮件实际发送待后续接入）
  - 未登录时不显示订阅面板

### 优先级中

- [x] **扩展信源列表**
  - 国际通讯社（Reuters、AP、BBC 等）
  - 中国/官方源（新华社、中国新闻网、CGTN）
  - AI 一手（OpenAI、DeepMind、Anthropic、Meta AI 等）
  - 投资/市场信源（CNBC、Yahoo Finance、FT 代理）
  - 科技/开发者信源（Hacker News、arXiv、GitHub Blog 等）

- [x] **多栏/分类展示**
  - 首页按方向分组展示，每组先显示有限条目
  - 支持筛选、搜索、置顶/收藏（localStorage）

- [x] **性能与现代化优化**
  - 遵循 Core Web Vitals（轻量、无重型依赖）
  - 渐进式增强、可访问性（焦点、标签、aria）、深色模式完善
  - PWA 支持（基础 manifest + theme-color）

### 优先级低 / 后续

- [ ] 用户个人仪表盘自定义
- [ ] 历史记录与搜索
- [ ] 更多中英文源混合展示优化
- [ ] 监控与错误告警
- [ ] 日报邮件实际发送（基于已保存的订阅偏好）
- [ ] 配置 `DEEPSEEK_API_KEY` 启用真实 AI 提炼（若尚未配置）

## 相关文档

- 建站方案详细文档（早期输出）：可参考对话中生成的「一手信源仪表盘建站方案」
- 信源配置：`lib/sources.ts`
- RSS API：`app/api/feeds/route.ts`
- **设置指南（AI Key + Supabase）**：`docs/setup-guide.md`
- **优化方向汇总**：`docs/optimization-directions.md`
- **信息质量优化方案**：`docs/source-quality-optimization.md`
- **Agent 偏好与规则**：`AGENTS.md`
- **Agent 反馈与学习日志**：`FEEDBACK.md`
- **定时任务**：`.github/workflows/fetch-feeds.yml`、`docs/create-feed-items.sql`

## 下一步建议（优先级高）

1. **在 Supabase SQL Editor 执行** `docs/create-feed-items.sql`（创建 `feed_items` 表 + 索引 + 策略）。
2. 在 Vercel Dashboard **Settings > Environment Variables** 添加/确认（2026 最新）：
   - `CRON_SECRET`（生成强随机字符串，例如 `openssl rand -hex 32`）
   - `SUPABASE_SERVICE_ROLE_KEY`：优先使用新 **Secret Key**（`sb_secret_...`），或 Legacy `service_role` key（均在 Supabase Settings → API Keys 获取）
3. 在 GitHub 仓库 **Settings > Secrets and variables > Actions** 添加 `CRON_SECRET`（值必须与 Vercel 完全一致）。
4. 复制 `.env.example` 为 `.env.local` 并填写本地开发值，然后 `npm run dev` 测试。
5. 手动触发 GitHub Workflow 测试抓取 → 前端应显示真实新闻 + AI 核心观点。

本地构建已验证通过（无 env vars 时返回空列表 + 提示）。配置完成后站点将完全可用。
