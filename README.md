# 一手信源仪表盘 (Primary Sources Dashboard)

多方向实时一手新闻聚合站点，提炼核心观点，提供信源链接。

- 遵循 [Google Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance)
- 使用 Material Design 3 (@material/web)
- 支持邮箱登录与订阅（开发中）

线上地址：https://primary-sources-dashboard.vercel.app

## 开发

```bash
npm install
npm run dev
```

## 邮箱登录（Supabase Auth 魔法链接）

已预置脚手架。详细步骤见 [docs/setup-guide.md](docs/setup-guide.md)。

## AI 核心观点提炼（Grok / xAI）

已预设支持。详细步骤见 [docs/setup-guide.md](docs/setup-guide.md)。

## 信源方向

- 国际通讯社
- 中国/官方
- AI 一手（OpenAI、DeepMind 等）
- 投资/市场
- 科技/开发者

## 文档

- [Agent 偏好与规则](AGENTS.md)
- [Agent 反馈与学习日志](FEEDBACK.md)
- [设置指南（AI Key + Supabase）](docs/setup-guide.md)
- [代办事项与项目计划](docs/todos.md)

仓库：https://github.com/Jogiter/primary-sources-dashboard
