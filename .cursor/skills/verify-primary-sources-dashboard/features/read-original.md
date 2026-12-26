# Read original

Read original lets a reader open the source article for a card in a new tab.

## Sub-features

- `original-present` shows `阅读原文` on each card.
- `original-href` points at the item `link` from `/api/feeds`.
- `original-new-tab` uses `target=_blank` on the inner anchor.

## How to get to it (user POV)

- Choose `阅读原文` on a card.

## Driving it with control-dashboard

Preconditions:

- Home is loaded with at least one card.
- `/api/feeds` returned the same item `link`.

- **Find the control.** Snapshot the homepage. Each card exposes a link named `阅读原文`.
- **Read the destination.** Evaluate the first card's inner anchor. Run `control-dashboard browser -- eval` with a script that reads `document.querySelector('md-text-button')?.shadowRoot?.querySelector('a')` and returns `href`, `target`, and `rel`. `href` is an `http` URL, and `target` is `_blank`.
- **Match the API.** Compare that `href` with the first `/api/feeds` item `link` only after confirming they belong to the same title. If the homepage order differs, match by title.
- **Optional open.** Click the link with a new tab only when proving navigation. Then list tabs and confirm a second tab URL is the article or its redirect target. Close the extra tab afterwards.
- **Proof.** Save the eval JSON and a homepage screenshot under `/tmp/psd-verify/artifacts/read-original/`. The JSON contains a non-empty `href` and `target=_blank`.

## Gotchas

- The host `md-text-button` may not expose `href` on the custom element. Read the shadow-root anchor.
- Some sources, including Anthropic, use `news.google.com` RSS links. That is the stored `link`, not a verification failure, unless the href is empty.
- `control-dashboard browser -- click @REF --new-tab` needs the inner link ref, not the generic clickable wrapper.
