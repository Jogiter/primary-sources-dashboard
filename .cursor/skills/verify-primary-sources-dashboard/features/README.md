# Primary Sources Dashboard verification map

This directory is the maintained source for verifying the user-facing behavior of 一手信源仪表盘. Read the index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch the verification instance at `http://127.0.0.1:3010` with `control-dashboard launch`.
- Never drive `http://localhost:3000`. That port is the user's shared session.
- Run `control-dashboard doctor` and require `doctor=pass`.
- `.env.local` may supply Supabase keys so `/api/feeds` can return stored items. If `items` is empty, record that as an unmet precondition for journeys that need cards; do not weaken the journey.
- Put nothing on `PATH`. Invoke `.cursor/skills/verify-primary-sources-dashboard/scripts/control-dashboard` by repo-relative path.
- Browser session name is stored in `/tmp/psd-verify/browser.session`.

## Driving conventions

- Start every recipe from a fresh open of `http://127.0.0.1:3010/` unless its preconditions say otherwise.
- Prefer accessible names (`搜索新闻`, `AI一手`, `阅读原文`) over CSS position.
- Treat every command as literal.
- Run browser actions through `control-dashboard browser -- …`.
- After a mutation such as favoriting a source, restore `localStorage['source-favorites']` during cleanup of that journey. Do not remove proof artifacts.
- Wait for `数据截至`, `今日精选`, or `没有匹配的新闻条目`. Do not use a fixed sleep as the ready signal.
- Default homepage mode is `值得看`. Use `全部条目` when a journey needs title-only or low-score cards from the API payload.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes an accessibility snapshot and a screenshot with `一手信源仪表盘` visible.
- Record the feature ID and entry point used with every artifact.
- Report an unreachable path with the attempted command and the unmet precondition.
- Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with control-dashboard` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

Keep implementation details out of the map. Name only user paths, stable handles, required state, commands, and observable proof.

## Features

- [Browse feeds](./browse-feeds.md) covers homepage load, status line, cards, core views, and original links presence.
- [Search and filter](./search-filter.md) covers search, category chips, combined empty state, and clearing back to all items.
- [Favorite sources](./favorite-sources.md) covers starring a source, favorites-only filter, and persistence in localStorage.
- [Email login form](./email-login.md) covers opening and cancelling the magic-link form without sending mail.
- [Read original](./read-original.md) covers the `阅读原文` link target and new-tab behavior.
