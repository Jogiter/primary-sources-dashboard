# Browse feeds

Browse feeds lets a reader open the dashboard, wait for stored items, and scan titles, sources, categories, languages, and core views.

## Sub-features

- `browse-open` loads `/` and shows the app identity.
- `browse-status` shows the data-as-of line after `/api/feeds` returns (`数据截至`, display limit, and current list mode).
- `browse-digest` shows `今日精选` when unfiltered and items qualify.
- `browse-cards` renders one card per visible item with source, category, and language.
- `browse-core-view` shows a core-view block when the item has `coreView`.
- `browse-empty` shows `没有匹配的新闻条目` only when the filtered list is empty, not while loading.

## How to get to it (user POV)

- Open `http://127.0.0.1:3010/` in the browser.
- There is no other homepage route.

## Driving it with control-dashboard

Preconditions:

- `control-dashboard doctor` reports `doctor=pass`.
- `GET /api/feeds` returns HTTP 200. If `items` is empty, `browse-cards` fails with that reason.

- **Open home.** Open the verification URL. Run `control-dashboard browser -- open http://127.0.0.1:3010/`. The heading `一手信源仪表盘` is present.
- **Wait for feeds.** Wait until loading finishes. Run `control-dashboard browser -- wait --text "数据截至"`. The status line mentions `展示最近` and `当前` with a count and `值得看` or `全部`.
- **Confirm view mode.** The snapshot includes toggle buttons `值得看` and `全部条目`. Default is `值得看` (filled).
- **Confirm cards.** Snapshot interactive elements. Run `control-dashboard browser -- snapshot`. At least one `阅读原文` link is present when the visible list is non-empty (often under `今日精选` first).
- **Confirm categories.** The snapshot includes buttons `全部`, `AI一手`, `中国官方`, `国际通讯社`, `投资市场`, and `科技开发者` when those categories exist in the payload.
- **Proof.** Capture the loaded homepage. Run `control-dashboard browser -- snapshot > /tmp/psd-verify/artifacts/browse-feeds/home.aria.txt` and `control-dashboard browser -- screenshot /tmp/psd-verify/artifacts/browse-feeds/home.png`. Also save `curl -fsS http://127.0.0.1:3010/api/feeds > /tmp/psd-verify/artifacts/browse-feeds/feeds.json`. The snapshot names `一手信源仪表盘`. `feeds.json` `count` is the API payload size (up to `displayLimit`); the status line `当前 N 条` is the filtered visible count and may be lower than `count`.

## Gotchas

- The first paint can show `正在加载已入库信源…` with no cards. Waiting for `数据截至` is required.
- `feeds.json` `count` is the API total; status-line `当前 N 条` reflects filters (`值得看`, category, search, muted sources).
- Optional `上次入库` appears when `lastIngest` is present in `/api/feeds` after cron has run against `ingest_runs`.
- Title-only cards may omit the core-view block; that is expected in strict mode.
- `themeColor` may warn in the console. That warning does not fail this journey.
