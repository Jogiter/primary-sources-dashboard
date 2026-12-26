# Email login form

Email login lets a reader open a magic-link form, cancel it, and, only with a mailbox they own, request a login email. Subscription settings stay hidden while logged out.

## Sub-features

- `login-open` replaces `邮箱登录` with the email form.
- `login-cancel` restores the `邮箱登录` button.
- `login-required` keeps the email textbox required.
- `login-send` is optional and only runs with a user-owned mailbox.
- `login-subscription-hidden` keeps `订阅设置` absent while logged out.

## How to get to it (user POV)

- Choose `邮箱登录` in the homepage header.

## Driving it with control-dashboard

Preconditions:

- Home is loaded.
- The browser session is logged out. If an email address and `退出` are visible, stop and report that the session is already authenticated.

- **Open form.** Choose `邮箱登录`. Run `control-dashboard browser -- find role button click --name "邮箱登录"`. A textbox `输入邮箱` appears with buttons `发送魔法链接` and `取消`.
- **Required field.** Run `control-dashboard browser -- snapshot -i`. The `输入邮箱` textbox is required. Do not submit an empty form as a success path.
- **Cancel.** Choose `取消`. Run `control-dashboard browser -- find role button click --name "取消"`. `邮箱登录` returns.
- **Logged-out subscription.** Run `control-dashboard browser -- snapshot`. `订阅设置` is absent.
- **Send mail.** Skip unless the user provided a mailbox. If they did, run `control-dashboard browser -- find role textbox fill "<owned-email>" --name "输入邮箱"` and `control-dashboard browser -- find role button click --name "发送魔法链接"`, then record the on-page message. Do not invent an address.
- **Proof.** Save the open-form snapshot and the cancelled homepage snapshot under `/tmp/psd-verify/artifacts/email-login/`. The first shows `输入邮箱`; the second shows `邮箱登录`.

## Gotchas

- Submitting the form calls Supabase `signInWithOtp` and can send a real email. Cancel is the default proof.
- `/auth/callback` redirects failures to `/auth/auth-code-error`, and that page is not in the app router. Do not treat a missing error page as part of this form journey.
- `createBrowserClient` expects `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. If the form opens but send fails, record the on-page `发送失败` text.
