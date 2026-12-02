# Powvy website assistant

Public, bilingual website chat. The UI uses the site's manga theme and lives in `assets/chat.js` / `assets/chat.css`. The Worker uses Cloudflare Workers AI; there is no provider token in the browser.

## Deploy

Run `npm install`, `npm run test:chat`, then `npm run deploy:chat` with the owner's Cloudflare login. Schema: `npx wrangler d1 execute powvy-site-chat --remote --config chat-api/wrangler.jsonc --file chat-api/schema.sql`. Publish the static site through its usual GitHub Pages deployment.

`public-facts.json` contains only facts selected from the public homepage. Review and update it when projects change, then redeploy. Never import private chats or local notes. Replies are AI-generated and can still be inaccurate; this assistant has no action tools.

## Limits and privacy

- 1,200 characters per message, 8 messages / 5,000 characters per request, 16 KB request body.
- 12 attempts per IP per hour and 60 AI requests globally per UTC day, atomically enforced in D1, including requests from spoofed origins. These are initial conservative usage limits; failures after reservation count too.
- D1 stores expiring usage counters, not messages. IP-derived keys rotate daily and expire. Cloudflare processes inference content. Application request logging is disabled.
- Chat history exists only in page memory; clearing/reloading removes it. No automatic forwarding, mailbox, CRM or human inbox was created. Visitors can explicitly open the existing public WhatsApp contact.
- Provider failure, timeout or exhausted limits show a retry/human-contact state; no fabricated offline replies.

## Verify

`npm run test:chat` tests input boundaries, role restrictions, provider errors and concurrent quota enforcement with in-memory SQLite. For UI tests run a local static server at port 8778 and `npm run test:chat-ui` (installed Chrome required). UI tests mock AI responses and cover Chinese/English, safe text rendering, errors, clearing, dismissal and desktop/mobile layout. Real inference must be checked separately after Worker deployment.

## Private visitor inbox

Visitors explicitly submit contact details and a message from the chat panel. An optional unchecked box includes up to the last 20 chat messages / 8,000 characters. The form requires consent; these submissions are not sent to AI. Ordinary chats remain unsaved.

`POST /messages` saves to D1 (5 submissions/IP/day, 100 globally/day). Records expire after 180 days; expired records are removed daily by a scheduled Worker and when submitting or reading the inbox. A UUID prevents duplicate records on retry. `GET /messages` and `DELETE /messages/:id` require `Authorization: Bearer <INBOX_KEY>`; list pages contain at most 50 records. Configure the random owner password with `wrangler secret put INBOX_KEY --config chat-api/wrangler.jsonc`. Never put it in site assets or git.

Open `/inbox.html` to sign in, read, or delete messages. The password lives only in page memory; refresh/sign-out requires entering it again. This version does not send replies or email notifications automatically.

After schema changes: `npx wrangler d1 execute powvy-site-chat --remote --file chat-api/schema.sql --config chat-api/wrangler.jsonc`.
Run `node tests/inbox-ui.mjs` with the local site on port 8778; API security checks are included in `npm run test:chat`.

INBOX_KEY must be a random 32-byte value, not a reused password. Generate it with `openssl rand -base64 32`, then set it manually with `npx wrangler secret put INBOX_KEY --config chat-api/wrangler.jsonc` from the repository root. Never commit it. Failed logins are limited to 20 per IP per hour and 100 globally per UTC day; once either ceiling is reached, correct credentials are also blocked for that window. Successful logins do not increment these counters.

收件箱密钥必须随机生成 32 字节，仅由站主手动设置。每 IP 每小时 20 次失败、全站每天 100 次失败后，即使密码正确也会在相应时间窗口内被拒绝。
