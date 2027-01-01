# Favorite sources

Favorite sources lets a reader star a source, see every card from that source marked, and filter the homepage to starred sources only.

## Sub-features

- `fav-star` toggles one source from a card star button.
- `fav-source-wide` marks every card that shares that `sourceId`.
- `fav-filter` shows only starred sources after `收藏筛选`.
- `fav-persist` writes `source-favorites` to localStorage.

## How to get to it (user POV)

- Choose the star button on a card, labeled `收藏来源` or `取消收藏来源`.
- Choose `收藏筛选`, which becomes `只看收藏来源` while active.

## Driving it with control-dashboard

Preconditions:

- Home is loaded with at least one card that exposes `收藏来源` (star on the card headline, distinct from per-card `屏蔽来源`).
- `localStorage['source-favorites']` is empty or known. Record the starting value with `control-dashboard browser -- eval "localStorage.getItem('source-favorites')"`.

- **Ensure cards.** After load, run `control-dashboard browser -- wait --text "今日精选"` or `数据截至`. If `收藏来源` is missing, click `全部条目` and category chip `全部` so digest or section cards render.
- **Star a source.** Choose the first `收藏来源` button. Run `control-dashboard browser -- find role button click --name "收藏来源"`. That control's accessible name becomes `取消收藏来源`.
- **Source-wide mark.** Run `control-dashboard browser -- snapshot -i`. Every card from the same source now shows `取消收藏来源`.
- **Filter favorites.** Choose `收藏筛选`. Run `control-dashboard browser -- find role button click --name "收藏筛选"`. The button name becomes `只看收藏来源`, and every remaining card is starred.
- **Persistence.** Run `control-dashboard browser -- eval "localStorage.getItem('source-favorites')"`. The value is a JSON array of source ids.
- **Restore.** Choose `只看收藏来源` to leave the filter, then unstar with `control-dashboard browser -- find role button click --name "取消收藏来源"`. After proof is saved, run `control-dashboard browser -- eval "localStorage.removeItem('source-favorites')"`.
- **Proof.** Save snapshot, screenshot, and the localStorage value under `/tmp/psd-verify/artifacts/favorite-sources/`. The snapshot shows `只看收藏来源` and starred cards only.

## Gotchas

- Favorites are stored by source id, not by article. Starring one BBC card stars every BBC card.
- Reloading the page keeps favorites. A proof that only checks the star color without localStorage is incomplete.
- The verification browser session is isolated from the user's Chrome profile. Still restore storage so a later journey in the same session starts clean.
- `find role button click --name "收藏来源"` clicks the first match. Record which source that card belongs to before asserting source-wide marks.
