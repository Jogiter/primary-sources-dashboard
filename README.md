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

已预置脚手架。启用步骤：

1. 在 [supabase.com](https://supabase.com) 创建免费项目
2. 在 Authentication → Providers 中开启 Email（确保 Magic Link 已启用）
3. 在 Vercel 项目 **Settings → Environment Variables** 添加：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. 重新部署

## AI 核心观点提炼（Grok / xAI）

已预设支持。在 Vercel 项目 **Settings → Environment Variables** 中添加：

- `XAI_API_KEY`：你的 xAI API Key
- `XAI_MODEL`（可选）：默认 `grok-4.7`

设置后重新部署即可启用。无 Key 时自动使用本地规则提炼。

## 信源方向

- 国际通讯社
- 中国/官方
- AI 一手（OpenAI、DeepMind 等）
- 投资/市场
- 科技/开发者

## 文档

- [代办事项与项目计划](docs/todos.md)

仓库：https://github.com/Jogiter/primary-sources-dashboard
