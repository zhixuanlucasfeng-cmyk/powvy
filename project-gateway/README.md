# Project entry gateway / 项目入口网关

Provides stable project entry URLs while preserving each application's own authentication, cookies, streaming responses and human-support features. Targets are fixed by deployment configuration; callers cannot choose a target.

为项目提供统一入口，保留应用原有登录、Cookie、流式回复和人工客服功能。目标由部署配置固定，访客不能指定任意上游。

Upstream response security headers are preserved; missing HSTS, nosniff, referrer-policy and frame restrictions receive safe defaults. Client `X-Powvy-Gateway` values are discarded and replaced by the deployment's `GATEWAY_SECRET`. Missing gateway secrets fail closed. Upstreams must also validate that secret to prevent bypassing the gateway. Client Cookie and Authorization headers remain intact because the apps need them.

保留上游安全响应头，对缺失项补充默认值。外部传入的网关标记不可信，必须替换为当前部署的密钥；缺少密钥则拒绝服务。上游还需校验此密钥，才能限制绕过网关的访问。不得删除应用自身需要的 Cookie 或 Authorization。

Run `node --test tests/project-gateway.test.mjs` and use `wrangler deploy --dry-run` with each configured environment before a separately authorized deployment. No secrets belong in this public repository. Operational notes are kept locally under the git-ignored `docs/private/` directory.

测试使用本地模拟上游；dry-run 仅打包。部署、密钥设置和旧服务停用需另行执行。本仓库不保存密钥，运维细节保留在本机忽略目录。
