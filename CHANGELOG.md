# Changelog

## 1.0.12 (2026-12-29)
- Wired live `402/429` JSON parsing in Webview (`error.data.auto_fix_preview`, `checkout_note`, `activate_hint`, `resetAt`) aligned with `slopsquat-api` (`#476`), replacing generic fallback text with concise diagnostic details, Creem MoR EU VAT / Beleg note, and 1-field `ch_...` activation.

## 1.0.11 (2026-12-29)
- Repaired corrupted README header blockquote, 4-column table separator, and escaped `npx -y <pkg>` code span.
- Embedded 30-second silent looping Demo GIF (`media/demo-30s.gif`, `1280x720`) and pricing comparison card (`media/pricing-comparison.png`) locally inside VSIX for zero-external-dependency Open VSX & VS Code MP display.
- Backfilled missing `1.0.10` changelog header below.

## 1.0.10 (2026-12-29)
- Unified above-the-fold pricing and quota copy to `2 free calls/day per IP`, `$9` 30d Solo Pass (`prod_34dKCEf27Tx4xWTisGufUx`, zero auto-renew), and `$49` 90d Team Pass (`prod_1CENIyBiLdpYRZkObnGTce`, up to 5 devs, 15,000 calls, zero auto-renew); removed stale `$19/mo` offers.

## 1.0.9 (2026-12-29)
- Unified DROP175 + GUARD239: added reproducible zero-install first-local-scan guide in README and GitHub Pages docs, aligned all free hosted check copy to `2 free calls/day per IP` with count-calls-not-clicks disclosure, added `src/allowance.js` to distinguish fixed 30d/90d pass terms from recurring monthly quotas (and bundled it into `scripts/build-vsix.mjs`), and added paid-key 429 messaging.
- Removed stale `prod_4jslo9QjLAJehF1jED0zLv` (`VB1` one-time SKU) annual wording from all extension/CLI/Action/docs surfaces and standardized `$49` hosted pricing on the `$49` one-time 90-day Team Project Pass (`prod_1CENIyBiLdpYRZkObnGTce`, up to 5 devs, 15,000 calls, zero auto-renew).
- Cleared stale committed `.vsix` binaries (`1.0.0`, `1.0.1`) and added `*.vsix` to `.gitignore`.

## 1.0.8 (2026-12-26)
- Upgraded StatusBar click into an interactive in-editor Auto-Fix Webview Panel (`createWebviewPanel`) featuring full free risk diagnostics, CSS-blurred remediation diff preview, 1-click live `slopsquat-api.tryouraitools.com` gateway verification, `$9` 30d Solo / `$49` 90d Team Pass Creem checkouts, and inline `ch_...` license activation.
- Tightened marketplace description under 180 characters (`KB_20` ASO alignment).

## 1.0.7 (2026-12-26)
- Added lazy `onLanguage` (`json`, `jsonc`, `pip-requirements`) + active/opened editor auto-scan so single-file opens update the Status Bar immediately with zero popups.
- Upgraded Status Bar click action into a 1-click Remediation Preview & Pro Upgrade QuickPick (`Preview Security Fixes`, `Verify Live CVEs`, `Export SARIF`, `Copy Manager Expense Note`).

## 1.0.6 (2026-12-26)
- Migrated Hosted MCP & Creem key-claim endpoints from `*.workers.dev` to branded custom domain `https://slopsquat-api.tryouraitools.com` for enterprise procurement trust.

## 1.0.5 (2026-12-26)
- Replaced `onStartupFinished` with lazy `workspaceContains` (`package.json`, `requirements.txt`, `mcp.json`) & command/view activation for instant status bar protection and faster IDE boot.
- Added above-the-fold `Free Online Web Tool` link in README driving traffic to `tryouraitools.com/tools/vibecheck-rls-claude-audit/`.

## 1.0.4 (2026-12-26)
- Added dedicated `$9` AI SlopSquat & MCP Guard 30-Day Starter Pass checkout redirecting straight to the SlopSquat MCP Gateway `/claim` portal.
- Added inline CodeLens above flagged `package.json`, `requirements.txt`, and `mcp.json` lines (`Verify Live Registry & CVEs`), Status Bar free-quota soft counter, and 1-click `Copy Manager Expense Note` command for 60-second company-card PDF/VAT receipt reimbursement.

## 1.0.3 (2026-12-26)
- Added explicit 1-click opt-in command `Verify Live npm/PyPI 404 & OSV CVEs` in Sidebar, Quick Fix lightbulb, and Scan toast (zero silent background uploads, sends only package names and versions).
- Fixed live MCP gateway payload schema (`{ name, version }` objects) and added live OSV.dev CVE diagnostics.
- Earlier `5/day` and `$49/yr` notes in this historical entry were superseded in `1.0.9` (`2 free calls/day per IP` and `$49` one-time 90-day Team Pass).

## 1.0.2 (2026-12-26)
- Added UTM-attributed deep links in README, manifest, and PR Security Report for VibeCheck RLS/Claude Audit, Developer Toolkits, and Germany 2027 E-Rechnung Sandbox.
- Preserved root GitHub Action (`action.yml` + `src/cli.js`) and `ZIP_DEFLATED` Open VSX packaging.

## 1.0.1 (2026-12-26)
- Instant 1-step IDE Pro activation: paste your Creem checkout ID (`ch_...`) directly into `SlopSquat & MCP Guard: Activate Pro Key or Creem Checkout ID` without switching to a browser.
- Added 1-click sidebar item for Pro key / checkout ID activation and above-the-fold Free vs Pro comparison table in README.
- Full support for Hosted MCP keys on Gateway `v1.2.1` (note: `$49/yr` copy superseded in `1.0.9` by `$49` one-time 90-day Team Pass `prod_1CENIyBiLdpYRZkObnGTce`).

## 1.0.0 (2026-12-24)
- Initial Open VSX & VS Code Marketplace release.
- Free local real-time scanner for `package.json`, `requirements.txt`, and AI IDE MCP configs (`.cursor/mcp.json`, `.vscode/mcp.json`, `mcp.json`, `claude_desktop_config.json`).
- Catches AI-hallucinated typosquats, unpinned wildcard dependencies, unpinned `npx -y` MCP servers, hardcoded API secrets, broad filesystem roots, and insecure `http://` MCP endpoints.
- Optional live npm/PyPI existence + OSV CVE verification via Hosted MCP Gateway (historical `20 free daily calls` note superseded in `1.0.9` by `2 free calls/day per IP`) and Pro SARIF 2.1.0 + PR Markdown export.
