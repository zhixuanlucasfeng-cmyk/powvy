# Powvy website assistant / 网站助手

Bilingual public-project chat and an opt-in private message form. The assistant is identified as AI, not Lucas. Ordinary chats are processed by Cloudflare Workers AI but are not saved to D1 or forwarded to the owner.

中英双语项目助手与自愿留言表单。助手明确标注为 AI；普通聊天交给 Cloudflare Workers AI 处理，不保存至 D1，也不自动转发给 Lucas。

## Limits and privacy / 限制与隐私

When a visitor consents and submits the message form, D1 stores their optional name, contact details, message, language, submission ID/time and optional conversation excerpt (up to 20 turns / 8,000 characters). Only the authenticated owner inbox can read these records. They are retained for 180 days and deleted by the daily 03:00 UTC cleanup (so physical removal may take up to one extra day). The owner can delete individual messages or all messages before an ID. Visitors can request deletion through the same message form, identifying their earlier submission. A deletion request is not an automatic deletion or a guaranteed response time.

访客勾选同意并提交后，D1 保存选填称呼、联系方式、留言、语言、提交编号及时间，以及自愿附上的对话（最多 20 条、8,000 字）。仅经密钥验证的站主收件箱可读取。保留 180 天，每日 UTC 03:00 清理，实际删除可能多等待一天。站主可单条或批量删除；访客可通过同一表单注明原留言并请求删除。提交删除请求不代表已自动删除。

Raw IPs are not stored in D1. Daily salted hashes of IPv4 addresses or IPv6 /64 prefixes are used for limits, with expired counters removed by the same cron. Turnstile receives the client IP and challenge token for verification. No message content is logged by this code; Worker observability is disabled. Do not send passwords or sensitive personal information.

D1 不保存原始 IP，只保存用于限流、按天变化的 IP 哈希（IPv6 归并到 /64）。过期限流记录由同一 cron 清理。Turnstile 接收 IP 与验证令牌。代码不记录留言正文日志，Worker 可观测日志已关闭，请勿提交密码或敏感资料。

- Chat: 6 AI calls per IP per UTC day, 60 globally. Each reply reserves two calls (generation + Llama Guard), so at most 3 / 30 complete replies. Failed inference may still consume reserved capacity.
- Messages: 3 submissions per IP per day, 100 globally, including retry attempts. Submission IDs prevent duplicate saved records.
- Failed inbox authentication: 20 per IP per hour, 100 globally per UTC day. Both limits are checked **before** credentials; once hit, even correct credentials are blocked. Successful logins do not increment failure counts.
- Input validation and Turnstile happen before D1 writes. First chat turn requires a challenge, later turns can use a 30-minute HMAC session bound to conversation and IP bucket. Every message-form submission requires a fresh challenge.
- Assistant replies carry an HMAC bound to their content and conversation ID. Unsigned history cannot be used as an AI turn in chat; attached unsigned replies are labelled visitor-supplied in the inbox. Signatures authenticate generated text, not its factual truth or a complete conversation.
- Llama Guard checks generated output; unsafe replies become a fixed refusal, and unavailable or unrecognized guard results fail closed.
- Browser chat origins: `https://powvy.org` and `https://www.powvy.org`. The former shared GitHub Pages origin is no longer allowed. Repository search found only this site's chat integration, no separate GitHub-origin chat client.

## Owner setup before any deployment / 发布前由站主配置

No secrets are provided in the repository. Do not deploy until these are configured:

1. In Cloudflare Turnstile, create a managed widget allowing `powvy.org` and `www.powvy.org`. Set its **public** sitekey as Worker variable `TURNSTILE_SITE_KEY`. Server validation checks hostname and the `chat` / `message` action.
2. Set `TURNSTILE_SECRET` from that widget with `npx wrangler secret put TURNSTILE_SECRET --config chat-api/wrangler.jsonc`.
3. Generate separate random values with `openssl rand -base64 32` for `CHAT_SIGNING_KEY` and a **new** `INBOX_KEY`. Set each manually using `npx wrangler secret put <NAME> --config chat-api/wrangler.jsonc`. Never reuse a human password or commit/paste the keys into project notes.
4. Leave `LOCAL_DEV` unset in production. Only the literal string `true` bypasses Turnstile, for isolated local tests; it does not bypass reply signatures or quotas.
5. The D1 binding and existing schema are unchanged. Inbox is served at `https://powvy-site-chat.zhixuanlucasfeng.workers.dev/inbox`, with its key held only in page memory. Reload/sign-out clears the key. Public Pages must not serve the inbox UI.

站主需在发布前配置 Turnstile 公钥与密钥，并分别生成 32 字节随机的聊天签名密钥、新收件箱密钥。生产环境不得启用 `LOCAL_DEV`。更换聊天签名密钥会使旧会话和旧签名失效。此次修复不自动修改任何线上密钥。

## Local verification / 本地验证

From the repository root:

```sh
node --test tests/chat-api.test.mjs
npx wrangler deploy --dry-run --config chat-api/wrangler.jsonc
```

Browser regression tests use a local static site on port 8778, mock AI/Turnstile responses and exercise the Worker inbox separately. They do not write visitor messages to production. Local D1 tests use an in-memory database. Dry-run packages the Worker without publishing it.
