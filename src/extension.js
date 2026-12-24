'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vscode = require('vscode');
const {
  CREEM_PRO_ANNUAL_URL,
  CREEM_PRO_MONTHLY_URL,
  KEY_CLAIM_URL,
  buildMarkdownPrReport,
  buildSarifReport,
  isSupportedFile,
  scanFileContent,
  scanWorkspace,
  summarizeAudit,
  verifyPackagesWithHostedGateway,
} = require('./scanner');

const SECRET_KEY_ID = 'slopsquatMcpGuard.proBearerKey';

class GuardItem extends vscode.TreeItem {
  constructor(label, description = '', command = undefined) {
    super(label, vscode.TreeItemCollapsibleState.None);
    this.description = description;
    this.command = command;
  }
}

class GuardTreeProvider {
  constructor() {
    this._emitter = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._emitter.event;
    this.lastAudit = null;
    this.hasProKey = false;
  }

  refresh(audit, hasProKey) {
    this.lastAudit = audit;
    this.hasProKey = Boolean(hasProKey);
    this._emitter.fire();
  }

  getTreeItem(el) {
    return el;
  }

  getChildren(el) {
    if (el) return [];
    const items = [
      new GuardItem(
        this.hasProKey ? 'Tier: PRO ACTIVE' : 'Tier: FREE (Static + 20/day Live)',
        this.hasProKey ? 'Click to update Bearer key' : 'Upgrade $19/mo or $49/yr',
        { command: this.hasProKey ? 'slopsquatMcpGuard.activateKey' : 'slopsquatMcpGuard.openUpgrade', title: 'Manage Plan' },
      ),
      new GuardItem('Scan Workspace (Free)', 'package.json, requirements.txt, mcp.json', {
        command: 'slopsquatMcpGuard.scanWorkspace',
        title: 'Scan Workspace',
      }),
      new GuardItem(
        'Pro Export: SARIF + PR Report',
        this.hasProKey ? 'Writes .slopsquat-guard/' : 'Requires $19/mo Pro key',
        { command: 'slopsquatMcpGuard.exportProReport', title: 'Export Pro Report' },
      ),
    ];

    if (this.lastAudit) {
      const m = this.lastAudit.metrics;
      items.push(
        new GuardItem(
          `Summary: ${m.criticalCount} CRIT / ${m.highCount} HIGH / ${m.warnCount} WARN`,
          `${this.lastAudit.scannedFiles.length} file(s)`,
        ),
      );
      for (const f of this.lastAudit.findings.slice(0, 35)) {
        const lineIdx = Math.max(0, (f.line || 1) - 1);
        items.push(
          new GuardItem(
            `[${f.severity}] ${f.code}`,
            `${f.target}: ${f.detail}`,
            f.filePath && fs.existsSync(f.filePath)
              ? {
                  command: 'vscode.open',
                  title: 'Open Finding',
                  arguments: [vscode.Uri.file(f.filePath), { selection: new vscode.Range(lineIdx, 0, lineIdx, 0) }],
                }
              : undefined,
          ),
        );
      }
    }
    return items;
  }
}

function publishDiagnostics(collection, audit) {
  collection.clear();
  const byFile = new Map();
  for (const f of audit.findings || []) {
    if (!f.filePath) continue;
    if (!byFile.has(f.filePath)) byFile.set(f.filePath, []);
    const lineIdx = Math.max(0, (f.line || 1) - 1);
    const sev =
      f.severity === 'CRITICAL' || f.severity === 'HIGH'
        ? vscode.DiagnosticSeverity.Error
        : vscode.DiagnosticSeverity.Warning;
    const diag = new vscode.Diagnostic(new vscode.Range(lineIdx, 0, lineIdx, 120), `[${f.code}] ${f.detail}`, sev);
    diag.source = 'SlopSquat & MCP Guard';
    byFile.get(f.filePath).push(diag);
  }
  for (const [fp, list] of byFile.entries()) {
    collection.set(vscode.Uri.file(fp), list);
  }
}

async function showUpgradePicker() {
  const pick = await vscode.window.showQuickPick(
    [
      { label: 'Pro Monthly ($19/mo via Creem)', description: '1,000 live npm/PyPI/OSV checks + SARIF & PR Export', url: CREEM_PRO_MONTHLY_URL },
      { label: 'Annual Pro Bundle ($49/yr via Creem)', description: 'Pro security toolkit + export unlock', url: CREEM_PRO_ANNUAL_URL },
      { label: 'Already paid? Claim Bearer Key', description: 'Verify Creem checkout_id in 1 second', url: KEY_CLAIM_URL },
    ],
    { placeHolder: 'Unlock Live Registry Verification & SARIF / PR Report Export' },
  );
  if (pick?.url) {
    vscode.env.openExternal(vscode.Uri.parse(pick.url));
  }
}

function activate(context) {
  const diagnostics = vscode.languages.createDiagnosticCollection('slopsquat-mcp-guard');
  const treeProvider = new GuardTreeProvider();
  vscode.window.registerTreeDataProvider('slopsquatMcpGuardView', treeProvider);
  context.subscriptions.push(diagnostics);

  async function runFreeScan() {
    const folders = vscode.workspace.workspaceFolders || [];
    const root = folders[0]?.uri?.fsPath || '';
    const audit = root ? scanWorkspace(root) : summarizeAudit([], [], []);
    const key = await context.secrets.get(SECRET_KEY_ID);
    publishDiagnostics(diagnostics, audit);
    treeProvider.refresh(audit, Boolean(key));
    return { audit, root };
  }

  context.subscriptions.push(
    vscode.commands.registerCommand('slopsquatMcpGuard.scanWorkspace', async () => {
      const { audit } = await runFreeScan();
      const m = audit.metrics;
      vscode.window.showInformationMessage(
        `SlopSquat & MCP Guard: ${audit.scannedFiles.length} file(s) scanned | ${m.criticalCount} CRITICAL, ${m.highCount} HIGH, ${m.warnCount} WARN.`,
      );
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('slopsquatMcpGuard.activateKey', async () => {
      const raw = await vscode.window.showInputBox({
        prompt: 'Enter your Hosted MCP Gateway Pro Bearer Key (from /claim)',
        password: true,
        placeHolder: 'hmg_live_... or hck_live_...',
      });
      if (!raw || !raw.trim()) return;
      await context.secrets.store(SECRET_KEY_ID, raw.trim());
      await runFreeScan();
      vscode.window.showInformationMessage('SlopSquat & MCP Guard Pro key saved securely in IDE SecretStorage.');
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('slopsquatMcpGuard.openUpgrade', showUpgradePicker),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('slopsquatMcpGuard.exportProReport', async () => {
      const key = await context.secrets.get(SECRET_KEY_ID);
      if (!key) {
        const choice = await vscode.window.showWarningMessage(
          'Pro SARIF & PR Security Report export requires an active Pro key ($19/mo or $49/yr via Creem).',
          'Upgrade Now',
          'Enter Key',
        );
        if (choice === 'Upgrade Now') await showUpgradePicker();
        if (choice === 'Enter Key') await vscode.commands.executeCommand('slopsquatMcpGuard.activateKey');
        return;
      }

      const { audit, root } = await runFreeScan();
      if (!root) {
        vscode.window.showErrorMessage('Open a workspace folder before exporting reports.');
        return;
      }

      let mergedFindings = [...audit.findings];
      try {
        const liveFindings = await verifyPackagesWithHostedGateway(audit.packages, key);
        mergedFindings = [...liveFindings, ...mergedFindings];
      } catch (err) {
        vscode.window.showWarningMessage(`Live registry check skipped (${err.message}); exporting static findings.`);
      }

      const finalAudit = summarizeAudit(audit.scannedFiles, mergedFindings, audit.packages);
      publishDiagnostics(diagnostics, finalAudit);
      treeProvider.refresh(finalAudit, true);

      const outDir = path.join(root, '.slopsquat-guard');
      fs.mkdirSync(outDir, { recursive: true });
      const sarifPath = path.join(outDir, 'report.sarif.json');
      const mdPath = path.join(outDir, 'PR_SECURITY_REPORT.md');
      fs.writeFileSync(sarifPath, JSON.stringify(buildSarifReport(finalAudit, root), null, 2), 'utf8');
      fs.writeFileSync(mdPath, buildMarkdownPrReport(finalAudit), 'utf8');

      const doc = await vscode.workspace.openTextDocument(mdPath);
      await vscode.window.showTextDocument(doc);
      vscode.window.showInformationMessage('Exported .slopsquat-guard/report.sarif.json and PR_SECURITY_REPORT.md.');
    }),
  );

  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((doc) => {
      if (isSupportedFile(doc.uri.fsPath)) {
        const res = scanFileContent(doc.uri.fsPath, doc.getText());
        if (res.findings.length > 0) runFreeScan();
      }
    }),
  );

  runFreeScan();
}

function deactivate() {}

module.exports = { activate, deactivate };
