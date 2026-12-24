# Changelog

## 1.0.0 (2026-12-24)
- Initial Open VSX & VS Code Marketplace release.
- Free local real-time scanner for `package.json`, `requirements.txt`, and AI IDE MCP configs (`.cursor/mcp.json`, `.vscode/mcp.json`, `mcp.json`, `claude_desktop_config.json`).
- Catches AI-hallucinated typosquats, unpinned wildcard dependencies, unpinned `npx -y` MCP servers, hardcoded API secrets, broad filesystem roots, and insecure `http://` MCP endpoints.
- Optional live npm/PyPI existence + OSV CVE verification via Hosted MCP Gateway (`20 free daily calls` without signup) and Pro SARIF 2.1.0 + PR Markdown export.
