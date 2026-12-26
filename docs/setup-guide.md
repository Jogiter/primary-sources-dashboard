# 设置指南：AI API Key 与 Supabase 免费项目

本文档记录当前项目中核心观点提炼（DeepSeek Flash）与邮箱登录（Supabase Auth）的配置流程，供后续参考。

仓库：https://github.com/Jogiter/primary-sources-dashboard  
线上地址：https://primary-sources-dashboard.vercel.app  
最后更新：2026-12-21

---

## 1. DeepSeek Flash API Key 配置（核心观点提炼）

### 当前实现逻辑
- 代码位置：`app/api/feeds/route.ts`
- 当环境变量 `DEEPSEEK_API_KEY` 存在时：
  1. 尝试抓取新闻原文页面并提取文本（超时 7 秒，最多约 3500 字符）
  2. 将标题 + 内容发送给 DeepSeek Flash，生成 1-2 句核心观点（帮助读者一眼判断是否值得深读）
  3. 成功则标记 `aiGenerated: true`，前端显示 AI 徽章
- 无 Key、抓取失败或 API 调用失败时，自动降级到本地规则提炼（取摘要第一句）
- 结果随 `/api/feeds` 一起缓存（`revalidate = 600`，即 10 分钟）
- 默认模型：`deepseek-flash`（当前最新 Flash 模型 DeepSeek-V4.1-Flash-1214，可通过 `DEEPSEEK_MODEL` 覆盖）
- API 端点：`https://api.deepseek.com/chat/completions`（OpenAI 兼容格式）

### 价格参考（2026 年 12 月）
- **deepseek-flash**：约 $0.15–0.30 / 百万输入 tokens（off-peak / peak），$0.60–1.20 / 百万输出 tokens
- 极低成本，个人使用通常每月几美元

### 配置步骤
1. 登录 [DeepSeek Platform](https://platform.deepseek.com/) 创建 API Key（可充值预付额度，或查看是否有促销额度）
2. 登录 Vercel → 进入 `primary-sources-dashboard` 项目
3. 进入 **Settings → Environment Variables**
4. 添加以下变量（建议 Production 与 Preview 都设置）：
   - **Name**: `DEEPSEEK_API_KEY`  
     **Value**: 你的 DeepSeek API Key
   - **Name**: `DEEPSEEK_MODEL`（可选）  
     **Value**: `deepseek-flash`（默认即最新 Flash）
5. 保存后，推送任意 commit 或在 Vercel 手动 **Redeploy**
6. 刷新线上站点，卡片上出现真实 AI 核心观点并带 AI 标记即表示成功

### 注意事项
- Key 仅在服务端 API Route 中使用，不会暴露到前端
- Hobby 计划有函数执行时间限制，当前实现已做超时与降级处理
- 成本极低，建议在 DeepSeek 控制台设置用量告警

---

## 2. Supabase 免费项目创建与配置（邮箱魔法链接登录 + 订阅 + Service Role Key）

### 免费计划说明（2026 年）
Supabase Free 计划对个人仪表盘完全够用，**无需付费**：
- 价格：$0
- 最多 2 个活跃项目
- 数据库：500 MB / 项目
- 认证：50,000 月活跃用户（MAU）
- 文件存储：1 GB
- 流量：5 GB / 月
- 注意：连续 1 周无活动会被暂停（可一键恢复）；无自动备份

### 当前实现逻辑
- 使用 `@supabase/supabase-js` + `@supabase/ssr`
- 客户端：`lib/supabase/client.ts`
- 服务端：`lib/supabase/server.ts`
- 魔法链接回调：`app/auth/callback/route.ts`
- 登录 UI：`components/AuthButton.tsx`（已集成到仪表盘顶部）
- 订阅偏好：`components/SubscriptionPanel.tsx`（存入 user_metadata）
- 登录后可获取用户邮箱并保存订阅方向

### 详细创建与配置步骤

#### 步骤 1：注册并登录
1. 打开 [https://supabase.com](https://supabase.com)
2. 点击 **Start your project** 或 **Sign In**
3. 使用 GitHub / Google / 邮箱注册（推荐 GitHub）

#### 步骤 2：创建组织与项目
1. 登录后点击 **New Project**
2. 选择或创建 Organization（个人用默认即可）
3. 填写项目信息：
   - **Name**：例如 `primary-sources-dashboard`
   - **Database Password**：设置一个强密码（记住，后续可用）
   - **Region**：选择离你较近的区域（例如 Singapore 或 Tokyo）
   - **Pricing Plan**：选择 **Free**
4. 点击 **Create new project**，等待 1-2 分钟初始化完成

#### 步骤 3：开启 Email 认证（Magic Link）
1. 进入项目后，左侧菜单点击 **Authentication**
2. 点击 **Providers**
3. 找到 **Email**，确认已开启（默认开启）
4. 确保 **Enable Email provider** 开启，**Confirm email** 可按需要设置（魔法链接通常不强制确认也可）
5. （可选）点击 **URL Configuration**：
   - **Site URL**：填 `https://primary-sources-dashboard.vercel.app`
   - **Redirect URLs**：添加 `https://primary-sources-dashboard.vercel.app/auth/callback` 以及本地开发地址（如 `http://localhost:3000/auth/callback`）

#### 步骤 4：获取 API 密钥（含 Service Role Key）
1. 左侧菜单点击 **Project Settings**（齿轮图标）
2. 点击 **API**
3. 复制以下**三项**（非常重要）：
   - **Project URL**（例如 `https://xxxxxxxxxxxx.supabase.co`）—— 用于 `NEXT_PUBLIC_SUPABASE_URL`
   - **Project API keys** → **anon** **public** key（以 `eyJ` 开头）—— 用于 `NEXT_PUBLIC_SUPABASE_ANON_KEY`（前端安全）
   - **Project API keys** → **service_role** key（以 `eyJ` 开头，更长）—— 用于 `SUPABASE_SERVICE_ROLE_KEY`（仅服务端，拥有完整数据库权限，**必须保密**）

**Service Role Key 说明**：
- 它绕过所有 Row Level Security (RLS) 策略，允许 cron 任务安全地 upsert 和 delete `feed_items` 表。
- 仅在 Vercel 环境变量和 GitHub Secrets 中使用，**绝不** 暴露到前端代码或浏览器。
- 与 anon key 不同，它拥有管理员权限，因此必须像 API Key 一样严格保护。

#### 步骤 5：在 Vercel 配置环境变量（新增 Service Role Key）
1. 登录 [Vercel](https://vercel.com)
2. 进入 `primary-sources-dashboard` 项目
3. 点击 **Settings** → **Environment Variables**
4. 添加以下变量（建议 **Production**、**Preview**、**Development** 都选）：
   - **Key**: `NEXT_PUBLIC_SUPABASE_URL`  
     **Value**: Project URL
   - **Key**: `NEXT_PUBLIC_SUPABASE_ANON_KEY`  
     **Value**: anon public key
   - **Key**: `SUPABASE_SERVICE_ROLE_KEY`  
     **Value**: service_role key（**仅服务端使用**）
   - **Key**: `CRON_SECRET`（强烈推荐）  
     **Value**: 一个强随机字符串（至少 32 字符，例如使用 `openssl rand -hex 32` 生成）
5. 点击 **Save**

#### 步骤 6：重新部署
1. 在 Vercel 项目页面点击 **Deployments**
2. 对最新一次部署点击 **Redeploy**（或推送任意新 commit 触发自动部署）
3. 等待部署完成

#### 步骤 7：验证（包含 cron 和 Service Role）
1. 打开 https://primary-sources-dashboard.vercel.app
2. 点击右上角「邮箱登录」验证魔法链接是否正常。
3. 检查顶部状态栏是否显示“AI 提炼已启用”（需配置 DEEPSEEK_API_KEY）。
4. 触发一次 cron 测试（见下方 GitHub 部分），刷新页面确认出现真实新闻卡片和 AI 核心观点。
5. 登录后确认出现订阅面板。

### 注意事项（重点：Service Role Key）
- `NEXT_PUBLIC_` 前缀的变量会暴露到浏览器（**仅** anon key 设计上安全，**绝不要** 把 service_role key 设为 NEXT_PUBLIC_）。
- `SUPABASE_SERVICE_ROLE_KEY` 和 `CRON_SECRET` **仅用于服务端**（cron route 和 lib/feeds.ts），拥有完整数据库权限，必须严格保密。
- Service Role Key 用于绕过 RLS，让 GitHub Actions / Vercel Cron 能安全写入 `feed_items` 表。
- 免费套餐足够开发和小规模使用。
- 登录态由 Supabase 管理 cookie，服务端也可通过 `createClient()` 获取当前用户。
- 订阅偏好保存在用户的 `user_metadata` 中，无需额外建表。

---

## 3. 完整启用检查清单（含 Service Role Key）

| 功能              | 所需环境变量                                      | 状态判断方式                              |
|-------------------|--------------------------------------------------|------------------------------------------|
| 真实 AI 提炼      | `DEEPSEEK_API_KEY`（可选 `DEEPSEEK_MODEL`）      | 卡片出现 **AI** 徽章 + 顶部提示已启用     |
| 邮箱登录 + 订阅   | `NEXT_PUBLIC_SUPABASE_URL`<br>`NEXT_PUBLIC_SUPABASE_ANON_KEY` | 右上角可发送魔法链接，登录后出现订阅面板 |
| Cron 定时抓取 + 存储 | `SUPABASE_SERVICE_ROLE_KEY`<br>`CRON_SECRET`     | GitHub Actions 成功运行，无 401 错误；数据库有数据 |
| 本地/生产构建     | 以上全部（或至少 URL + ANON）                    | `npm run build` 成功，无 "supabaseUrl is required" 错误 |

**Service Role Key 配置要点**：
- 在 Supabase **Project Settings → API** 复制 **service_role** key。
- 在 **Vercel** 和 **GitHub Secrets** 都添加 `SUPABASE_SERVICE_ROLE_KEY`。
- 它允许 cron 任务绕过 RLS 安全地 upsert/delete 数据。
- 绝不用于前端或公开变量。

---

## 4. 相关文件
- AI 提炼：`app/api/feeds/route.ts`
- 登录组件：`components/AuthButton.tsx`
- 订阅面板：`components/SubscriptionPanel.tsx`
- Supabase 客户端：`lib/supabase/client.ts`
- Supabase 服务端：`lib/supabase/server.ts`
- 回调路由：`app/auth/callback/route.ts`
- 代办事项：`docs/todos.md`
