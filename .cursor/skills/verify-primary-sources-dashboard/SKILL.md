---
name: verify-primary-sources-dashboard
description: Drive the Primary Sources Dashboard web UI the way a reader does, on an isolated local instance, and capture proof. Use when verifying homepage feeds, search, category filters, favorites, login form, or original-article links.
---

# Verify Primary Sources Dashboard

This skill is for the next agent. Drive the real Next.js app. Do not treat a passing `curl` of `/api/feeds` as UI proof.

Primary surface: browser UI at `/`.
Other surfaces: `GET /api/feeds`, `GET /api/cron/fetch-feeds`, `GET /api/cron/cleanup`, `GET /auth/callback`. Cron auth is covered by `verify-cron-auth`, not this skill.

Helper: `.cursor/skills/verify-primary-sources-dashboard/scripts/control-dashboard`

Feature map: `.cursor/skills/verify-primary-sources-dashboard/features/README.md`

## Launch

The user's `next dev` on port 3000 is a shared instance. Never drive it.

From the repo root:

```bash
chmod +x .cursor/skills/verify-primary-sources-dashboard/scripts/control-dashboard
.cursor/skills/verify-primary-sources-dashboard/scripts/control-dashboard launch
```

This starts `./node_modules/.bin/next dev --port 3010 --hostname 127.0.0.1` from the repo root. Next.js loads `.env.local` if present. Ready means both:

- `GET http://127.0.0.1:3010/` returns HTML containing `一手信源仪表盘`
- `GET http://127.0.0.1:3010/api/feeds` returns JSON with an `items` array

A listening port alone is not ready. Launch waits up to 60 seconds.

State lives in `/tmp/psd-verify` (`server.pid`, `server.log`, `browser.session`). Evidence lives in `/tmp/psd-verify/artifacts`.

Teardown is `cleanup` below. If port 3010 is already occupied by a process this run did not start, launch refuses.

## Doctor

Read-only. Run this first whenever anything looks off:

```bash
.cursor/skills/verify-primary-sources-dashboard/scripts/control-dashboard doctor
```

Pass requires: our pid alive, port 3010 listening, homepage identity `一手信源仪表盘`, `/api/feeds` JSON. `doctor=pass` is the only healthy result.

## Drive

Harness: `agent-browser` through `control-dashboard browser`. Prefer accessible names from this app:

- heading `一手信源仪表盘`
- searchbox `搜索新闻`
- buttons `全部`, `AI一手`, `中国官方`, `国际通讯社`, `投资市场`, `科技开发者`
- buttons `值得看` / `全部条目`
- buttons `收藏筛选` / `只看收藏来源`
- button `收藏来源` / `取消收藏来源` (star on card headline; not `屏蔽来源`)
- button `屏蔽来源` per card (separate from favorites)
- button `邮箱登录`, textbox `输入邮箱`, buttons `发送魔法链接` / `取消`
- link `阅读原文`

```bash
.cursor/skills/verify-primary-sources-dashboard/scripts/control-dashboard browser -- open http://127.0.0.1:3010/
.cursor/skills/verify-primary-sources-dashboard/scripts/control-dashboard browser -- wait --text "数据截至"
.cursor/skills/verify-primary-sources-dashboard/scripts/control-dashboard browser -- snapshot -i
```

Read `features/README.md`, then the feature file for the journey. Drive every listed entry point or report the unmet precondition. Do not skip a mapped path because another path is easier.

Do not send a magic-link email unless the user provided a mailbox they own. Opening and cancelling the login form is the safe default.

Do not call `/api/cron/*` from this skill.

## Evidence

Proof standard:

- Exercise the reader path in the browser, not internal React state.
- Capture the action and the resulting state.
- For feeds, also record `/api/feeds` `count` and optional `lastIngest` as a side-effect check that the UI is not rendering a stale empty shell.
- Favorites proof includes `localStorage['source-favorites']`.
- Original-link proof includes the inner `md-text-button` anchor `href` and `target=_blank`.
- Mocks are not used. Supabase and RSS data are production boundaries already configured in `.env.local`.

Write artifacts under `/tmp/psd-verify/artifacts/<feature-id>/`:

```bash
mkdir -p /tmp/psd-verify/artifacts/browse-feeds
.cursor/skills/verify-primary-sources-dashboard/scripts/control-dashboard browser -- snapshot > /tmp/psd-verify/artifacts/browse-feeds/home.aria.txt
.cursor/skills/verify-primary-sources-dashboard/scripts/control-dashboard browser -- screenshot /tmp/psd-verify/artifacts/browse-feeds/home.png
```

A screenshot without the heading `一手信源仪表盘` is not identity proof.

## Cleanup

```bash
.cursor/skills/verify-primary-sources-dashboard/scripts/control-dashboard cleanup
```

Kills only the pid recorded in `/tmp/psd-verify/server.pid` and leftover listeners on port 3010 from that launch. Never `killall node` or `killall next`. Never kill the process on port 3000.

Cleanup keeps `/tmp/psd-verify/artifacts`. After cleanup, confirm the evidence files still exist.

## Helpers

`control-dashboard` is the only helper. Invoke it by the path above. Subcommands: `launch`, `doctor`, `browser -- …`, `cleanup`.
