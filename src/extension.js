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
  claimKeyFromCheckoutId,
  extractCheckoutId,
  isSupportedFile,
  scanFileContent,
  scanWorkspace,
  summarizeAudit,
  verifyPackagesWithHostedGateway,
} = require('./scanner');

const SECRET_KEY_ID = 'slopsquatMcpGuard.proBearerKey';
const REVIEW_COUNT_KEY = 'slopsquatMcpGuard.successCount';
const REVIEW_DISMISSED_KEY = 'slopsquatMcpGuard.reviewDismissed';
const OPEN_VSX_REVIEW_URL = 'https://open-vsx.org/extension/flyinghippo/ai-slopsquat-mcp-guard/reviews';
const VSCODE_REVIEW_URL = 'https://marketplace.visualstudio.com/items?itemName=flyinghippo.ai-slopsquat-mcp-guard&ssr=false#review-details';

async function maybePromptForReview(context) {
  try {
    if (context.globalState.get(REVIEW_DISMISSED_KEY)) return;
    const next = (Number(context.globalState.get(REVIEW_COUNT_KEY)) || 0) + 1;
    await context.globalState.update(REVIEW_COUNT_KEY, next);
    if (next !== 3) return;
    const choice = await vscode.window.showInformationMessage(
      'AI SlopSquat & MCP Guard has completed 3 workspace security audits. If it helped catch supply-chain or MCP risks, would you consider leaving an honest review?',
      'Open VSX Review',
      'VS Code Marketplace',
      "Don't ask again",
    );
    if (choice === 'Open VSX Review') {
      await context.globalState.update(REVIEW_DISMISSED_KEY, true);
      vscode.env.openExternal(vscode.Uri.parse(OPEN_VSX_REVIEW_URL));
    } else if (choice === 'VS Code Marketplace') {
      await context.globalState.update(REVIEW_DISMISSED_KEY, true);
      vscode.env.openExternal(vscode.Uri.parse(VSCODE_REVIEW_URL));
    } else if (choice === "Don't ask again") {
      await context.globalState.update(REVIEW_DISMISSED_KEY, true);
    }
  } catch {}
}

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
        this.hasProKey ? 'Click to update key' : 'Upgrade $19/mo or $49/yr',
        { command: this.hasProKey ? 'slopsquatMcpGuard.activateKey' : 'slopsquatMcpGuard.openUpgrade', title: 'Manage Plan' },
      ),
      ...(!this.hasProKey
        ? [
            new GuardItem('Activate Pro Key or Checkout ID', 'Paste ch_... or hmg_... (1-step, no account)', {
              command: 'slopsquatMcpGuard.activateKey',
              title: 'Activate Pro Key or Checkout ID',
            }),
          ]
        : []),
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

function createQuickFixProvider() {
  return {
    provideCodeActions(document, range, context) {
      const relevant = (context.diagnostics || []).filter((d) => d.source === 'SlopSquat & MCP Guard');
      if (relevant.length === 0) return [];
      const actions = [];
      const first = relevant[0];

      const infoAction = new vscode.CodeAction(
        'SlopSquat Guard: Inspect Risk Details (Free)',
        vscode.CodeActionKind.QuickFix,
      );
      infoAction.command = {
        command: 'slopsquatMcpGuard.showRiskInfo',
        title: 'Show Risk Guidance',
        arguments: [first.message],
      };
      infoAction.diagnostics = [first];
      actions.push(infoAction);

      const proAction = new vscode.CodeAction(
        'SlopSquat Pro: Verify Live Registry & Export SARIF/PR Report ($19/mo or $49/yr Creem)',
        vscode.CodeActionKind.QuickFix,
      );
      proAction.command = {
        command: 'slopsquatMcpGuard.exportProReport',
        title: 'Run Pro Audit & Export',
      };
      proAction.diagnostics = [first];
      proAction.isPreferred = true;
      actions.push(proAction);

      return actions;
    },
  };
}

function activate(context) {
  const diagnostics = vscode.languages.createDiagnosticCollection('slopsquat-mcp-guard');
  const treeProvider = new GuardTreeProvider();
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBar.command = 'slopsquatMcpGuard.scanWorkspace';
  statusBar.tooltip = 'Click to run AI SlopSquat & MCP Config Guard scan';
  statusBar.show();

  vscode.window.registerTreeDataProvider('slopsquatMcpGuardView', treeProvider);
  context.subscriptions.push(
    diagnostics,
    statusBar,
    vscode.languages.registerCodeActionsProvider(
      [
        { pattern: '**/package.json' },
        { pattern: '**/requirements.txt' },
        { pattern: '**/mcp.json' },
        { pattern: '**/*.mcp.json' },
        { pattern: '**/claude_desktop_config.json' },
      ],
      createQuickFixProvider(),
      { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] },
    ),
    vscode.commands.registerCommand('slopsquatMcpGuard.showRiskInfo', (detail) => {
      vscode.window.showInformationMessage(`SlopSquat & MCP Guard: ${String(detail || 'Verify package existence and pin exact versions.')}`);
    }),
  );

  function updateStatusBar(audit) {
    const m = audit.metrics;
    const total = m.criticalCount + m.highCount + m.warnCount;
    if (total > 0) {
      statusBar.text = `$(warning) ${total} AI/MCP Risk${total === 1 ? '' : 's'} (${m.criticalCount} CRIT)`;
      statusBar.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
    } else {
      statusBar.text = '$(shield) SlopSquat Guard: Clean';
      statusBar.backgroundColor = undefined;
    }
  }

  async function runFreeScan() {
    const folders = vscode.workspace.workspaceFolders || [];
    const root = folders[0]?.uri?.fsPath || '';
    const audit = root ? scanWorkspace(root) : summarizeAudit([], [], []);
    const key = await context.secrets.get(SECRET_KEY_ID);
    publishDiagnostics(diagnostics, audit);
    updateStatusBar(audit);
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
      if (audit.scannedFiles.length > 0) {
        maybePromptForReview(context);
      }
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('slopsquatMcpGuard.activateKey', async () => {
      const raw = await vscode.window.showInputBox({
        prompt: 'Paste your Creem Checkout ID (ch_...) for instant 1-step activation, or your Pro Bearer Key (hmg_...)',
        password: true,
        placeHolder: 'ch_... or hmg_ck_... or hmg_live_...',
      });
      if (!raw || !raw.trim()) return;
      const trimmed = raw.trim();
      const checkoutId = extractCheckoutId(trimmed);
      if (checkoutId) {
        try {
          const claimed = await claimKeyFromCheckoutId(checkoutId);
          await context.secrets.store(SECRET_KEY_ID, claimed.apiKey);
          await runFreeScan();
          vscode.window.showInformationMessage(
            `Pro Activated (${claimed.tier.toUpperCase()} - ${claimed.monthlyQuota.toLocaleString('en-US')} live checks/mo). Saved securely in IDE SecretStorage.`,
          );
        } catch (err) {
          vscode.window.showErrorMessage(`SlopSquat Pro activation failed: ${err.message}`);
        }
        return;
      }
      await context.secrets.store(SECRET_KEY_ID, trimmed);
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
      maybePromptForReview(context);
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
