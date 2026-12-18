# 设置指南：AI API Key 与 Supabase 免费项目

本文档记录当前项目中核心观点提炼（Grok / xAI）与邮箱登录（Supabase Auth）的配置流程，供后续参考。

仓库：https://github.com/Jogiter/primary-sources-dashboard  
线上地址：https://primary-sources-dashboard.vercel.app  
最后更新：2026-12-18

---

## 1. Grok / xAI API Key 配置（核心观点提炼）

### 当前实现逻辑
- 代码位置：`app/api/feeds/route.ts`
- 当环境变量 `XAI_API_KEY` 存在时：
  1. 尝试抓取新闻原文页面并提取文本（超时 7 秒，最多约 3500 字符）
  2. 将标题 + 内容发送给 Grok，生成 1-2 句核心观点（帮助读者一眼判断是否值得深读）
  3. 成功则标记 `aiGenerated: true`，前端显示 AI 徽章
- 无 Key、抓取失败或 API 调用失败时，自动降级到本地规则提炼（取摘要第一句）
- 结果随 `/api/feeds` 一起缓存（`revalidate = 600`，即 10 分钟）
- 默认模型：`grok-4.7`（可通过 `XAI_MODEL` 覆盖）
- API 端点：`https://api.x.ai/v1/chat/completions`（OpenAI 兼容格式）

### 配置步骤
1. 登录 [xAI Console](https://console.x.ai/) 创建 API Key
2. 登录 Vercel → 进入 `primary-sources-dashboard` 项目
3. 进入 **Settings → Environment Variables**
4. 添加以下变量（建议 Production 与 Preview 都设置）：
   - **Name**: `XAI_API_KEY`  
     **Value**: 你的 xAI API Key
   - **Name**: `XAI_MODEL`（可选）  
     **Value**: `grok-4.7` 或其他可用模型（如 `grok-4`）
5. 保存后，推送任意 commit 或在 Vercel 手动 **Redeploy**
6. 刷新线上站点，卡片上出现真实 AI 核心观点并带 AI 标记即表示成功

### 注意事项
- Key 仅在服务端 API Route 中使用，不会暴露到前端
- Hobby 计划有函数执行时间限制，当前实现已做超时与降级处理
- 成本按 xAI 实际调用计费，建议在 xAI 控制台设置用量告警

---

## 2. Supabase 免费项目配置（邮箱魔法链接登录）

### 当前实现逻辑
- 使用 `@supabase/supabase-js` + `@supabase/ssr`
- 客户端：`lib/supabase/client.ts`
- 服务端：`lib/supabase/server.ts`
- 魔法链接回调：`app/auth/callback/route.ts`
- 登录 UI：`components/AuthButton.tsx`（已集成到仪表盘顶部）
- 登录后可获取用户邮箱，后续可用于保存偏好、订阅等

### 配置步骤
1. 前往 [https://supabase.com](https://supabase.com) 注册/登录
2. 创建新项目（选择免费套餐）
3. 进入项目后：
   - **Authentication → Providers** → 开启 **Email**
   - 确认 Magic Link / OTP 已启用（默认即可）
   - （可选）在 **Authentication → URL Configuration** 中设置 Site URL 为你的 Vercel 域名（如 `https://primary-sources-dashboard.vercel.app`），并添加 Redirect URLs：`https://primary-sources-dashboard.vercel.app/auth/callback`
4. 复制以下信息（在 **Project Settings → API**）：
   - **Project URL**（例如 `https://xxxx.supabase.co`）
   - **anon public** key
5. 登录 Vercel → `primary-sources-dashboard` 项目 → **Settings → Environment Variables**
6. 添加：
   - **Name**: `NEXT_PUBLIC_SUPABASE_URL`  
     **Value**: 上面的 Project URL
   - **Name**: `NEXT_PUBLIC_SUPABASE_ANON_KEY`  
     **Value**: 上面的 anon public key
7. 保存后重新部署
8. 刷新站点，点击右上角「邮箱登录」，输入邮箱后查收魔法链接即可登录

### 注意事项
- 使用 `NEXT_PUBLIC_` 前缀的变量会暴露到浏览器（anon key 设计上就是可公开的）
- 免费套餐足够开发和小规模使用
- 登录态由 Supabase 管理 cookie，服务端也可通过 `createClient()` 获取当前用户

---

## 3. 完整启用检查清单

| 功能         | 所需环境变量                          | 状态判断方式                     |
|----------------|---------------------------------------|-------------------------------|
| 真实 AI 提炼   | `XAI_API_KEY`（可选 `XAI_MODEL`）         | 卡片出现 AI 标记，顶部提示已启用 |
| 邮箱登录     | `NEXT_PUBLIC_SUPABASE_URL`<br>`NEXT_PUBLIC_SUPABASE_ANON_KEY` | 右上角可发送魔法链接并登录   |

两者都未配置时，站点仍可正常使用（AI 降级为本地提炼，登录按钮可点但发送会失败）。

---

## 4. 相关文件
- AI 提炼：`app/api/feeds/route.ts`
- 登录组件：`components/AuthButton.tsx`
- Supabase 客户端：`lib/supabase/client.ts`
- Supabase 服务端：`lib/supabase/server.ts`
- 回调路由：`app/auth/callback/route.ts`
- 代办事项：`docs/todos.md`
