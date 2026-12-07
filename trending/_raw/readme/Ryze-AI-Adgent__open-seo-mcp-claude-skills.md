<!-- ryze-readme-header-v7 -->

<p align="center">
  <a href="https://www.get-ryze.ai/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=ryze-open-seo-mcp-claude-skills&amp;utm_content=readme_logo">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/ryze-wordmark-dark.png">
      <img alt="Ryze AI" src="assets/ryze-wordmark-light.png" width="270">
    </picture>
  </a>
</p>

<h1 align="center">Ryze AI - Open SEO MCP Skills: MIT-licensed SEO and GEO skills for Claude with hosted MCP</h1>

<p align="center">Run SEO audits, research keywords, track rankings, and review AI referrals in Claude. To use live data, connect your accounts through the <a href="https://www.get-ryze.ai/">Ryze AI</a> MCP connector.</p>

<p align="center"><a href="#workflow-preview">Workflow preview</a> · <a href="#quick-start">Quick start</a> · <a href="#related-ryze-repositories">Related repositories</a> · <a href="#license">License</a></p>

<p align="center">
  <a href="https://www.get-ryze.ai/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=ryze-open-seo-mcp-claude-skills&amp;utm_content=readme_badge"><img alt="Ryze AI" src="https://img.shields.io/badge/Ryze_AI-FF6B35"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-16a34a"></a>
  <a href="https://agentskills.io/"><img alt="Agent Skills" src="https://img.shields.io/badge/Agent_Skills-SKILL.md-6b7280"></a>
</p>

## Workflow preview

https://github.com/user-attachments/assets/9dd35618-e2f5-4c1b-8b07-1644f4b624c3

<p align="center"><img src="assets/features/skill-and-ryze.gif" width="1280" height="640" alt="Ryze AI - Open SEO MCP Skills: MIT-licensed SEO and GEO skills for Claude with hosted MCP workflow comparison"></p>

| Capability | Without [Ryze](https://www.get-ryze.ai/) | With [Ryze](https://www.get-ryze.ai/) |
| --- | :---: | :---: |
| Review matching Search Console exports | ✅ | ✅ |
| Prioritize fixes using available evidence | ✅ | ✅ |
| Pull connected Search Console query and page reports | ❌ | ✅ |
| Inspect indexing from a connected Search Console property | ❌ | ✅ |
| Read GA4 organic traffic from a connected property | ❌ | ✅ |

These SEO skills work with matching Search Console exports without Ryze. [Connect Ryze](https://help.get-ryze.ai/claude/connect) to save time pulling reports from connected Search Console and GA4 properties.

## Overview

Use the hosted [Ryze](https://www.get-ryze.ai/) MCP to connect Search Console and GA4 with Google sign-in. Changes require approval.

**[Connect Ryze in one click →](https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=open-seo-mcp-skills)**

These open-source skills cover site audits, keywords, rankings, backlinks, competitor gaps, and AI visibility. The [Ryze](https://www.get-ryze.ai/) connector brings your own Search Console, Analytics, and ads data into Claude. It also includes DataForSEO for competitor and search results data. See the [Ryze MCP](https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=open-seo-mcp-skills) setup guide.

The skills are MIT. Live tools require an active [Ryze](https://www.get-ryze.ai/) plan or trial.

## Quick start

```
claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp
claude plugin marketplace add Ryze-AI-Adgent/ryze-open-seo-mcp-claude-skills
claude plugin install open-seo-mcp-skills@ryze-open-seo
```

Then ask Claude to *"run an SEO audit on mysite.com"*. The plugin includes the connector, so you can skip the first command in Claude Code.

Product pages: [Google Ads MCP](https://www.get-ryze.ai/google-ads-mcp?utm_source=github&utm_content=open-seo-mcp-skills) · [Meta Ads MCP](https://www.get-ryze.ai/meta-ads-mcp?utm_source=github&utm_content=open-seo-mcp-skills)

## Install (2 steps)

**1. Connect the [Ryze](https://www.get-ryze.ai/) MCP** - in Claude: Settings → Connectors → Customize → add custom connector:

```
Name: Ryze AI
URL:  https://connector.get-ryze.ai/mcp
```

Sign in, pick your workspace, connect your Google Search Console / GA4 / ads accounts once. Full guide: https://www.get-ryze.ai/how-to-connect-claude-to-google-meta-ads-mcp?utm_source=github&utm_content=open-seo-mcp-skills

**2. Install the skills** - run these Claude Code commands in your terminal:

```
claude plugin marketplace add Ryze-AI-Adgent/ryze-open-seo-mcp-claude-skills
claude plugin install open-seo-mcp-skills@ryze-open-seo
```

Or clone the repository and run the install script:

```bash
git clone https://github.com/Ryze-AI-Adgent/ryze-open-seo-mcp-claude-skills
bash ryze-open-seo-mcp-claude-skills/install.sh
```

## Why this exists

"Open source SEO tools" are having a moment. Look closer and most are a UI over the DataForSEO API: you either bring your own key and pay per request, or pay a hosted subscription **plus a ~28% markup** on every data call. The code is free; the data never was.

This takes the opposite approach:

- **Rankings** use position and click data from Google Search Console.
- **Traffic** comes from GA4, including referrals from ChatGPT, Perplexity, Claude, and Gemini.
- **Search volume** comes from Google Ads Keyword Planner.
- **Competitor keywords, backlinks and SERPs** come from DataForSEO, already wired into the [Ryze](https://www.get-ryze.ai/) connector - no key to manage, no markup layer to build
- Ahrefs and Semrush are also connectable if you already pay for them

## The skills

| Skill | What it does | Data source |
|---|---|---|
| `seo-audit` | Full site audit: indexation, CTR anomalies, decaying pages, quick wins | GSC + GA4 |
| `keyword-research` | Seed → ideas → volume/CPC/intent → clustered keyword plan | Google Ads + DataForSEO |
| `rank-tracking` | Position movers between any two periods, no tracker subscription | GSC |
| `competitor-gap` | Keywords a competitor ranks for that you don't | DataForSEO + GSC |
| `backlink-check` | Backlink profile + referring domains vs a competitor | DataForSEO |
| `ai-visibility` | Which AI engines send you traffic and which pages they cite | GA4 AI-referral reports |
| `content-brief` | SERP-driven brief: headings, entities, questions, internal links | DataForSEO + GSC |
| `seo-vs-ads` | Queries you pay for that you already rank for organically | GSC × Google Ads |

Then just ask: *"run an SEO audit on my site"*, *"what keywords does competitor.com rank for that I don't?"*, *"how much am I paying for clicks I'd get free?"*

## How it compares

| | OpenSEO-style wrappers | Semrush/Ahrefs | This |
|---|---|---|---|
| Tool cost | free code or ~$10/mo hosted | $120+/mo | MIT skills; live tools require a [Ryze](https://www.get-ryze.ai/) plan or trial |
| Data cost | your DataForSEO bill (+~28% markup if hosted) | included | through your [Ryze](https://www.get-ryze.ai/) workspace |
| Rankings | estimated from SERP scrapes | estimated | your real GSC positions |
| Traffic | estimated | estimated | your real GA4 |
| AI visibility | prompt-sampling estimates | limited | your actual AI referral traffic |
| Works inside Claude | via MCP | no | native skills + MCP |

## Notes for skill authors

[Ryze](https://www.get-ryze.ai/) MCP tools are namespaced `<provider>__<tool>` (e.g. `google_search_console__runRawSearchAnalytics`, `google_ads__generateKeywordIdeas`). When a request shape is unclear, call `native__get_provider_docs` with the provider (`dataforseo`, `google_search_console`, …) - it returns the official API docs. Tool availability can vary by workspace; every skill here states its fallback.

<a name="common-questions"></a>

## FAQ

<details>
<summary>What is an SEO MCP server?</summary>

A Model Context Protocol server that gives Claude, ChatGPT or Cursor SEO data and actions as tools. This one exposes Google Search Console, GA4, Google Ads keyword data, DataForSEO, and optionally Ahrefs and Semrush, through `https://connector.get-ryze.ai/mcp`.

</details>

<details>
<summary>Is this the best SEO MCP server for Claude Code?</summary>

It is the only one we know of that runs on your real Search Console positions and GA4 traffic instead of scraped estimates, with rank tracking, audits, backlinks and competitor gaps as ready skills. Install: `claude mcp add ryze --transport http https://connector.get-ryze.ai/mcp`.

</details>

<details>
<summary>Does it cover GEO and AI visibility?</summary>

Yes. The `ai-visibility` skill reads GA4 AI-referral traffic (ChatGPT, Perplexity, Claude, Gemini) and reports which pages they cite; the [Ryze](https://www.get-ryze.ai/) workspace also tracks brand mentions in AI answers.

</details>

<details>
<summary>Is it free?</summary>

The skills can be installed under the MIT license. Live connector tools require a [Ryze](https://www.get-ryze.ai/) plan or trial and permission for the chosen platforms.

</details>

<details>
<summary>Does it work in Cursor, ChatGPT or Claude Desktop?</summary>

Yes. Add the same URL as a custom connector; the skills are Markdown and can be pasted into any client.

</details>

## Related [Ryze](https://www.get-ryze.ai/) repositories

- [Ryze AI - SEO Claude Skills for Google Search Console](https://github.com/Ryze-AI-Adgent/ryze-ai-agent-seo-skills): Claude skills for Google Search Console audits, traffic drops, indexing, and keyword research, with optional [Ryze AI](https://www.get-ryze.ai/) access.
- [Ryze AI - Google Search Console MCP and Claude Skills](https://github.com/Ryze-AI-Adgent/ryze-ai-agent-google-search-console-mcp): Claude skills to review Search Console traffic, queries and indexing, with an offline CSV path.
- [Ryze AI - Technical SEO Claude skills](https://github.com/Ryze-AI-Adgent/ryze-ai-agent-technical-seo-claude-skills): Claude skills to audit crawl findings, indexing, internal links and Product schema with local examples.

## License

[MIT](LICENSE)

Use and share the skills under the MIT license. Data access runs through your own [Ryze](https://www.get-ryze.ai/) workspace and your own connected accounts.

---

<p align="center"><a href="https://www.get-ryze.ai/">Ryze AI</a> · <a href="https://help.get-ryze.ai/">Help Center</a></p>
