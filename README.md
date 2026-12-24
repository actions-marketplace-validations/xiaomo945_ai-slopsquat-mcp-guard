# AI SlopSquat & MCP Config Guard (Open VSX & VS Code)

Protect Cursor, Windsurf, VS Code, and VSCodium projects from **AI coding supply-chain attacks (slopsquatting)** and **misconfigured MCP servers**.

## What It Catches Free (100% Local Zero-Upload Static Scan)
1. **`package.json` & `requirements.txt` Phantom / Slopsquat Risks**:
   - Known typosquats of popular AI/web libraries (`lodsh`, `axois`, `reqeusts`, `open-ai-sdk`, `langchain-core-utils`, etc.)
   - Unpinned wildcards (`*`, `latest`, `>=0`) and raw remote URL / `http://` package sources
   - Suspicious AI-generated helper package patterns (`-gpt-helper`, `-ai-utils-pro`, `-auto-wrapper`)
2. **AI IDE MCP Config Security (`.cursor/mcp.json`, `.vscode/mcp.json`, `mcp.json`, `claude_desktop_config.json`)**:
   - Hardcoded plaintext secrets in `env` or `headers` (`sk-`, `ghp_`, `xoxb-`, `AKIA`, `creem_`, `Bearer ...`)
   - Unpinned `npx -y <pkg>` or `uvx <pkg>` commands without explicit `@version` pin (supply-chain rug-pull risk)
   - Overly permissive filesystem roots (`/` or `C:\`) passed to filesystem MCP servers
   - Unencrypted `http://` remote MCP URLs (non-localhost)

## Pro Audit & Export ($19/mo or $49/yr via Creem)
- **Live npm / PyPI Existence, 30-Day Age & OSV CVE Check** via our Hosted MCP Gateway (`https://ai-slopsquat-osv-license-guard-mcp-gateway.f76560453.workers.dev/mcp`, includes 20 free daily calls without signup).
- **1-Click SARIF 2.1.0 & Markdown PR Security Report Export** (writes `.slopsquat-guard/report.sarif.json` and `.slopsquat-guard/PR_SECURITY_REPORT.md` for GitHub Code Scanning & PR reviews).
- **Instant Activation**:
  - Starter Pro Export ($19/mo, 1,000 live checks/mo, cancel anytime): `https://www.creem.io/product/prod_6NCTbAQpNbz0gJk1asA9P1`
  - Annual Pro Bundle ($49/yr via Creem): `https://www.creem.io/product/prod_4jslo9QjLAJehF1jED0zLv`
  - Self-serve Bearer key claim: `https://ai-slopsquat-osv-license-guard-mcp-gateway.f76560453.workers.dev/claim`

## Publish Commands (Open VSX & VS Code Marketplace)
```bash
# Run unit tests & build .vsix locally
npm test
npm run package

# Publish to Open VSX (Cursor / Windsurf / VSCodium / Antigravity)
npx ovsx publish ai-slopsquat-mcp-guard-1.0.0.vsix -p "$OVSX_TOKEN"

# Publish to VS Code Marketplace
npx @vscode/vsce publish --packagePath ai-slopsquat-mcp-guard-1.0.0.vsix -p "$VSCE_PAT"
```
