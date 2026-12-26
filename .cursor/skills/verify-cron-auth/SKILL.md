---
name: verify-cron-auth
description: Formally check that Primary Sources Dashboard cron routes reject every unauthorized Authorization variant and accept only the configured Bearer CRON_SECRET. Use when changing app/api/cron, CRON_SECRET handling, or GitHub Actions/Vercel cron callers.
---

# Verify cron auth

Unauthenticated callers must not start feed storage or cleanup. The harm is an outsider triggering writes or deletes on `feed_items`.

This skill checks the real route handlers over HTTP. There is no TLA+ model and no `/statechart` step. TypeScript has no project-installed model checker, so the check enumerates the auth cases the code actually branches on and runs them against a live isolated server.

## Property

For `GET /api/cron/fetch-feeds` and `GET /api/cron/cleanup`:

- If `CRON_SECRET` is missing, the response is 401, even with a Bearer header.
- If `CRON_SECRET` is set, the response is 401 unless `Authorization` is exactly `Bearer ${CRON_SECRET}`.
- The matching Bearer request is not 401.

Covered code:

- `app/api/cron/fetch-feeds/route.ts` `GET`
- `app/api/cron/cleanup/route.ts` `GET`

The gate is the first branch in each handler:

```ts
if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
  return new NextResponse('Unauthorized', { status: 401 });
}
```

Sync commit: `63862f78028f98c5cc66e2b4af1ca3e7e46d1cb6`

If those files changed after this commit, re-read the handlers, update this skill if the gate changed, rerun the check, and only then move the sync commit forward.

## Bounds and assumptions

- Checks HTTP status of the two routes only.
- Does not prove `fetchAndStoreFeeds` or `cleanupOldItems` correctness.
- Does not prove GitHub Actions sends the header.
- Isolated server overrides `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to empty so an authorized request cannot write or delete production rows.
- Port `3011`. Never use port 3000.
- Case list is exhaustive for the current string-compare gate: missing header, empty header, raw secret, wrong scheme, wrong token, `Bearer ` only, correct bearer, and secret unset.

## Run

From the repo root:

```bash
node .cursor/skills/verify-cron-auth/scripts/check-cron-auth.mjs
```

The script starts `next dev` on `127.0.0.1:3011`, waits until `/api/feeds` answers, runs every case, restarts once with `CRON_SECRET` empty, then stops the server it started.

Pass prints `check-cron-auth=pass` and writes `/tmp/psd-cron-verify/report.json`.

## Reading a failure

- A unauthorized case that returns not-401 is a real bug: the route opened without the configured secret.
- The correct Bearer case returning 401 is a real bug: a legitimate cron caller would be locked out.
- A timeout or port conflict is a harness problem. Free 3011 or set `PSD_CRON_VERIFY_PORT`. Do not point the script at the user's 3000 server.
- If `/api/feeds` never becomes ready, read `/tmp/psd-cron-verify/server.log`.

Do not weaken a case to make the run pass. If product code intentionally changes the gate, update the cases and this property in the same change.

## Able to fail

A scratch break is: comment out the 401 return in either cron route, rerun the script, and expect `FAIL` on a missing-header case. Restore the file immediately after. Never leave the scratch change in the tree.
