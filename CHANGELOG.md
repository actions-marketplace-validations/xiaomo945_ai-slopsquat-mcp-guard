# Changelog

## 1.0.1 (2026-12-26)
- Instant 1-step IDE Pro activation: paste your Creem checkout ID (`ch_...`) directly into `SlopSquat & MCP Guard: Activate Pro Key or Creem Checkout ID` without switching to a browser.
- Added 1-click sidebar item for Pro key / checkout ID activation and above-the-fold Free vs Pro comparison table in README.
- Full support for both `$19/mo` Starter Pro and `$49/yr` Annual Pro Bundle keys on Hosted MCP Gateway `v1.2.1`.

## 1.0.0 (2026-12-24)
- Initial Open VSX & VS Code Marketplace release.
- Free local real-time scanner for `package.json`, `requirements.txt`, and AI IDE MCP configs (`.cursor/mcp.json`, `.vscode/mcp.json`, `mcp.json`, `claude_desktop_config.json`).
- Catches AI-hallucinated typosquats, unpinned wildcard dependencies, unpinned `npx -y` MCP servers, hardcoded API secrets, broad filesystem roots, and insecure `http://` MCP endpoints.
- Optional live npm/PyPI existence + OSV CVE verification via Hosted MCP Gateway (`20 free daily calls` without signup) and Pro SARIF 2.1.0 + PR Markdown export.
