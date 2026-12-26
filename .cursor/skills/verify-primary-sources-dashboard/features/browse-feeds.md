# Browse feeds

Browse feeds lets a reader open the dashboard, wait for stored items, and scan titles, sources, categories, languages, and core views.

## Sub-features

- `browse-open` loads `/` and shows the app identity.
- `browse-status` shows the update line after `/api/feeds` returns.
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
- **Wait for feeds.** Wait until loading finishes. Run `control-dashboard browser -- wait --text "已更新"`. The status line contains `共` and a count.
- **Confirm cards.** Snapshot interactive elements. Run `control-dashboard browser -- snapshot`. At least one `阅读原文` link is present when `/api/feeds` `count` is greater than 0.
- **Confirm categories.** The snapshot includes buttons `全部`, `AI一手`, `中国官方`, `国际通讯社`, `投资市场`, and `科技开发者` when those categories exist in the payload.
- **Proof.** Capture the loaded homepage. Run `control-dashboard browser -- snapshot > /tmp/psd-verify/artifacts/browse-feeds/home.aria.txt` and `control-dashboard browser -- screenshot /tmp/psd-verify/artifacts/browse-feeds/home.png`. Also save `curl -fsS http://127.0.0.1:3010/api/feeds > /tmp/psd-verify/artifacts/browse-feeds/feeds.json`. The snapshot names `一手信源仪表盘`, and `feeds.json` `count` matches the status-line total.

## Gotchas

- The first paint can show `正在抓取实时 RSS 数据...` with no cards. Waiting for `已更新` is required.
- Status-line count is the unfiltered `items.length`, not the filtered card count.
- `themeColor` may warn in the console. That warning does not fail this journey.
- Core-view text may repeat the title. Record that as a content finding; it does not by itself fail load proof.
