# Search and filter

Search and filter lets a reader narrow cards by text and category, see a complete empty state, and return to the full list.

## Sub-features

- `search-match` keeps cards whose title, source, category, snippet, or core view contains the query.
- `search-empty` shows `没有匹配的新闻条目` for a query with no matches.
- `filter-category` keeps only the chosen category.
- `filter-all` restores every category.
- `filter-combined` applies search and category together.

## How to get to it (user POV)

- Type in the homepage search box labeled `搜索新闻`.
- Choose a category chip, or `全部`.

## Driving it with control-dashboard

Preconditions:

- Home is loaded and `数据截至` is visible.
- `/api/feeds` contains at least one item whose source name includes `新华`, and at least one `AI一手` item. If either is missing, that sub-feature fails with the missing seed.

- **Widen list for search.** Default `值得看` hides many 新华社 title-only items. Run `control-dashboard browser -- find role button click --name "全部条目"` before search and category steps that need cards.
- **Search match.** Fill the search box with `新华`. Run `control-dashboard browser -- find role searchbox fill "新华" --name "搜索新闻"`. Then run `control-dashboard browser -- eval "Array.from(document.querySelectorAll('md-card')).length"`. Count is greater than 0. Titles or meta lines should reference 新华社 when seeds exist in the payload.
- **Search empty.** Replace the query with `___no_such_news_xyz___`. Run `control-dashboard browser -- find role searchbox fill "___no_such_news_xyz___" --name "搜索新闻"` and `control-dashboard browser -- wait --text "没有匹配的新闻条目"`. `document.querySelectorAll('md-card').length` is `0`.
- **Clear search.** Run `control-dashboard browser -- find role searchbox fill "BBC" --name "搜索新闻"` is not a clear. Click the searchbox, then run `control-dashboard browser -- press Meta+a` and `control-dashboard browser -- press Backspace`. If cards do not return, run `control-dashboard browser -- find role button click --name "全部"`.
- **Category filter.** With `全部条目` active, choose `AI一手`. Run `control-dashboard browser -- find role button click --name "AI一手"`. Every remaining card meta line contains `AI一手`. If `值得看` is active and count is 0 while `/api/feeds` still has `AI一手` rows, report strict-mode filtering, not a missing chip.
- **Combined miss.** Keep `AI一手` selected and search `新华`. Run `control-dashboard browser -- find role searchbox fill "新华" --name "搜索新闻"`. The empty state appears, because 新华社 is `中国官方`.
- **Proof.** Capture the `AI一手` filtered state before the combined miss. Save snapshot and screenshot under `/tmp/psd-verify/artifacts/search-filter/`. The artifacts show `AI一手` and at least one AI source name such as `OpenAI News` or `Anthropic`.

## Gotchas

- `fill` with an empty string may not clear a React-controlled search box. Select all and delete instead.
- Status-line `当前 N 条` may change when toggling `值得看` / `全部条目` or applying filters. Assert `md-card` contents, not only the status line.
- `今日精选` adds extra cards at the top when search is empty and no category chip is selected. Category + search journeys may hide the digest block; that is expected.
- Category chips are generated from loaded items. A missing chip means that category has no items, which is a failed precondition, not a missing button bug, unless `/api/feeds` still contains that category.
- After `open`, take a fresh snapshot before using `@eN` refs. `find role` does not need refs.
