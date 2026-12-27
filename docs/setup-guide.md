# 设置指南：AI API Key 与 Supabase 免费项目

本文档记录当前项目中核心观点提炼（DeepSeek Flash）与邮箱登录（Supabase Auth）的配置流程，供后续参考。

仓库：https://github.com/Jogiter/primary-sources-dashboard  
线上地址：https://primary-sources-dashboard.vercel.app  
最后更新：2026-12-26（对齐 cron 提炼与短摘要原文抓取）

---

## 1. DeepSeek Flash API Key 配置（核心观点提炼）

### 当前实现逻辑
- 提炼发生在 cron 路径：`lib/feeds.ts` 的 `fetchAndStoreFeeds()`，由 `/api/cron/fetch-feeds` 触发。`/api/feeds` 只读取已入库结果。
- 当环境变量 `DEEPSEEK_API_KEY` 存在时：
  1. 先用 RSS 摘要。摘要清洗后短于 100 字时，再调用 `fetchArticleText()` 抓取原文（超时 7 秒，最多约 3500 字符）。原文抓取并发上限为 3。
  2. 将标题 + 可用文本发送给 DeepSeek Flash，生成 1-2 句核心观点。
  3. 成功则标记 `ai_generated: true`，前端显示 AI 徽章。
- 无 Key 时不抓原文，直接走本地规则提炼。有 Key 但原文抓取失败或模型调用失败时，同样降级到本地规则（取可用文本第一句）。
- `/api/feeds` 的 `revalidate = 60`。页面展示依赖库里已写入的条目。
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

## 2. Supabase 免费项目创建与配置（2026 最新密钥体系）

### 免费计划说明（2026 年）
Supabase Free 计划对个人仪表盘完全够用，**无需付费**：
- 价格：$0
- 最多 2 个活跃项目
- 数据库：500 MB / 项目
- 认证：50,000 月活跃用户（MAU）
- 文件存储：1 GB
- 流量：5 GB / 月
- 注意：连续 1 周无活动会被暂停（可一键恢复）；无自动备份

### 当前实现逻辑（2026 更新）
- 使用 `@supabase/supabase-js` + `@supabase/ssr`
- 支持 **新 Secret Key**（`sb_secret_...`）作为推荐的 `SUPABASE_SERVICE_ROLE_KEY` 替代品
- 同时兼容旧 `service_role` JWT（Legacy）
- 客户端：`lib/supabase/client.ts`
- 服务端：`lib/supabase/server.ts`
- 魔法链接回调：`app/auth/callback/route.ts`
- 登录 UI：`components/AuthButton.tsx`
- 订阅偏好：`components/SubscriptionPanel.tsx`（存入 user_metadata）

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

#### 步骤 4：获取 API 密钥（2026 最新方式）
1. 进入项目后，点击左侧 **Settings**（齿轮图标）→ **API Keys**。
2. 在页面中你会看到两类密钥：
   - **推荐（新格式）**：创建或复制一个 **Secret Key**（格式为 `sb_secret_...`）。这是 2026 年官方推荐的密钥，安全性更高、可独立旋转。
   - **Legacy（兼容）**：切换到 **Legacy API Keys** 标签，可看到旧的 `anon key` 和 `service_role key`（JWT 格式，以 `eyJ` 开头）。

3. 复制以下三项（建议优先使用新 Secret Key）：
   - **Project URL** —— 用于 `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / publishable key** —— 用于 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Secret Key**（或 Legacy service_role key）—— 用于 `SUPABASE_SERVICE_ROLE_KEY`

**2026 密钥说明**：
- 新 `sb_secret_...` 密钥等价于旧 service_role，具有完整权限并绕过 RLS，推荐用于 cron 和后端。
- 旧 service_role 仍可使用，但官方正逐步淘汰。
- 所有 secret/service_role 密钥**仅用于服务端**，绝不暴露到浏览器。

#### 步骤 5：在 Vercel 配置环境变量（2026 推荐）
1. 登录 [Vercel](https://vercel.com)，进入项目 **Settings → Environment Variables**。
2. 添加以下变量（Production、Preview、Development 均建议配置）：
   - `NEXT_PUBLIC_SUPABASE_URL` → 你的 Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → anon / publishable key
   - `SUPABASE_SERVICE_ROLE_KEY` → 你复制的 **Secret Key**（`sb_secret_...`）或 Legacy service_role key
   - `CRON_SECRET`（强烈推荐） → 一个强随机字符串（建议 `openssl rand -hex 32` 生成）
   - `RSSHUB_BASE_URL`（可选） → 自建 RSSHub 根地址，无尾部斜杠；配置后 Reuters 使用 `reuters/world` 直链。未配置时仍走 Google News 世界版代理
3. 保存后，对最新 Deployment 执行 **Redeploy**。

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

### 注意事项（2026 最新）
- 优先使用**新 Secret Key**（`sb_secret_...`），它比旧 JWT 格式的 service_role 更安全、可独立管理。
- `SUPABASE_SERVICE_ROLE_KEY` 必须使用 Secret Key 或 service_role key，**绝不能** 暴露到前端（不要加 `NEXT_PUBLIC_` 前缀）。
- 新密钥和旧密钥均可绕过 RLS，用于 cron 抓取和数据写入。
- `CRON_SECRET` 用于保护 cron 接口，防止外部滥用。
- 免费计划完全够用。配置完成后建议设置用量告警。

---

## 3. 完整启用检查清单（2026 最新密钥）

| 功能                  | 所需环境变量                                           | 状态判断方式                                      |
|-----------------------|-------------------------------------------------------|--------------------------------------------------|
| 真实 AI 提炼          | `DEEPSEEK_API_KEY`（可选 `DEEPSEEK_MODEL`）           | 卡片出现 **AI** 徽章 + 顶部提示已启用             |
| 邮箱登录 + 订阅       | `NEXT_PUBLIC_SUPABASE_URL`<br>`NEXT_PUBLIC_SUPABASE_ANON_KEY` | 右上角可发送魔法链接，登录后出现订阅面板         |
| Cron 定时抓取 + 存储  | `SUPABASE_SERVICE_ROLE_KEY`（推荐新 Secret Key）<br>`CRON_SECRET` | GitHub Actions 成功、无 401、数据库有最新数据     |
| 本地/生产构建         | 以上全部（至少 URL + ANON）                           | `npm run build` 成功，无环境变量错误              |

**2026 密钥要点**：
- 优先使用**新 Secret Key**（`sb_secret_...`），它替代了旧 `service_role` JWT。
- 在 Supabase **Settings → API Keys** 页面获取。
- `SUPABASE_SERVICE_ROLE_KEY` 只用于服务端（cron / API routes），拥有完整权限并绕过 RLS。
- 配置完成后请更新 `docs/todos.md` 并测试 cron。

---

## 4. 相关文件
- AI 提炼：`lib/feeds.ts`（cron 写入）；读取：`app/api/feeds/route.ts`
- 登录组件：`components/AuthButton.tsx`
- 订阅面板：`components/SubscriptionPanel.tsx`
- Supabase 客户端：`lib/supabase/client.ts`
- Supabase 服务端：`lib/supabase/server.ts`
- 回调路由：`app/auth/callback/route.ts`
- 代办事项：`docs/todos.md`
