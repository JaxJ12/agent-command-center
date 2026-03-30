import * as vscode from 'vscode';
import { AgentCommandCenterProvider, AgentCommandCenterPanel } from './webviewProvider.js';
import { WebhookServer } from './webhookServer.js';
import { AuditLogger } from './auditLogger.js';
import { SecretManager } from './secretManager.js';
import type {
  AgentStatusPayload,
  ApprovalRequest,
  ApprovalResponse,
  TelemetryData,
} from './types.js';

// ============================================================================
// Agent Command Center — Extension Entry Point (Full Wiring)
// ============================================================================

let sidebarProvider: AgentCommandCenterProvider;
let webhookServer: WebhookServer;
let auditLogger: AuditLogger;
let secretManager: SecretManager;

// In-memory state for connected agents
const agents: Map<string, AgentStatusPayload> = new Map();
const pendingApprovals: Map<string, ApprovalRequest> = new Map();

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  console.log('[Agent Command Center] Extension activating...');

  // ---- Initialize Secret Manager ----
  secretManager = new SecretManager(context.secrets);

  // ---- Initialize Audit Logger (sql.js) ----
  const storagePath = context.globalStorageUri.fsPath;
  auditLogger = new AuditLogger(storagePath);
  try {
    await auditLogger.initialize();
    console.log(`[Agent Command Center] Audit logger initialized (${auditLogger.getCount()} entries)`);
  } catch (err) {
    console.error('[Agent Command Center] Failed to initialize audit logger:', err);
    vscode.window.showErrorMessage('Agent Command Center: Failed to initialize audit database.');
  }

  // ---- Initialize Webhook Server ----
  const config = vscode.workspace.getConfiguration('agentCommandCenter');
  const port = config.get<number>('webhookPort', 4711);
  const autoStart = config.get<boolean>('autoStartServer', true);

  webhookServer = new WebhookServer(port);

  // Wire webhook events → webview + state
  webhookServer.on('agent_status', (payload) => {
    const agentPayload = payload as AgentStatusPayload;
    agents.set(agentPayload.agentId, agentPayload);
    broadcastToWebviews({ type: 'AGENT_UPDATE', payload: agentPayload });
  });

  webhookServer.on('approval_request', (payload) => {
    const request = payload as ApprovalRequest;
    pendingApprovals.set(request.requestId, request);
    broadcastToWebviews({ type: 'APPROVAL_REQUEST', payload: request });

    // Also show a VS Code notification for high-risk actions
    if (request.riskLevel === 'critical' || request.riskLevel === 'high') {
      vscode.window.showWarningMessage(
        `⚠️ ${request.agentName}: ${request.title} [${request.riskLevel.toUpperCase()}]`,
        'Open Command Center',
      ).then((selection) => {
        if (selection === 'Open Command Center') {
          vscode.commands.executeCommand('agentCommandCenter.openPanel');
        }
      });
    }
  });

  webhookServer.on('telemetry', (payload) => {
    broadcastToWebviews({ type: 'TELEMETRY_UPDATE', payload: payload as TelemetryData });
  });

  if (autoStart) {
    try {
      await webhookServer.start();
      vscode.window.showInformationMessage(
        `Agent Command Center: Webhook server listening on port ${port}`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      vscode.window.showErrorMessage(`Agent Command Center: ${message}`);
    }
  }

  // ---- Sidebar Webview Provider (Activity Bar) ----
  sidebarProvider = new AgentCommandCenterProvider(context.extensionUri);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      AgentCommandCenterProvider.viewType,
      sidebarProvider,
      { webviewOptions: { retainContextWhenHidden: true } },
    ),
  );

  // Wire sidebar message handlers
  wireWebviewHandlers(sidebarProvider);

  // ---- "Open Panel" Command ----
  const openPanelCmd = vscode.commands.registerCommand(
    'agentCommandCenter.openPanel',
    () => {
      const panel = AgentCommandCenterPanel.createOrShow(context.extensionUri);
      wireWebviewHandlers(panel);
    },
  );

  // ---- "Export Audit Log" Command ----
  const exportAuditCmd = vscode.commands.registerCommand(
    'agentCommandCenter.exportAuditLog',
    async () => {
      try {
        const filePath = await auditLogger.exportToCSV();
        if (filePath) {
          broadcastToWebviews({
            type: 'EXPORT_COMPLETE',
            payload: { filePath, success: true },
          });
        }
      } catch (err) {
        console.error('[Agent Command Center] Export failed:', err);
        vscode.window.showErrorMessage('Failed to export audit log.');
        broadcastToWebviews({
          type: 'EXPORT_COMPLETE',
          payload: { filePath: '', success: false },
        });
      }
    },
  );

  context.subscriptions.push(openPanelCmd, exportAuditCmd);

  // ---- Cleanup on deactivation ----
  context.subscriptions.push({
    dispose: () => {
      webhookServer?.stop();
      auditLogger?.close();
    },
  });

  console.log('[Agent Command Center] Extension activated successfully.');
}

export function deactivate(): void {
  webhookServer?.stop();
  auditLogger?.close();
  console.log('[Agent Command Center] Extension deactivated.');
}

// ============================================================================
// Helpers
// ============================================================================

type MessageTarget = AgentCommandCenterProvider | AgentCommandCenterPanel;

function wireWebviewHandlers(target: MessageTarget): void {
  target.onMessage('WEBVIEW_READY', () => {
    console.log('[Agent Command Center] Webview ready — syncing state');

    // Send server status
    target.postMessage({
      type: 'SERVER_STATUS',
      payload: { running: webhookServer.isRunning, port: webhookServer.port },
    });

    // Sync current agents
    target.postMessage({
      type: 'AGENTS_SYNC',
      payload: Array.from(agents.values()),
    });

    // Sync pending approvals
    target.postMessage({
      type: 'APPROVALS_SYNC',
      payload: Array.from(pendingApprovals.values()),
    });
  });

  target.onMessage('APPROVAL_RESPONSE', (payload) => {
    const response = payload as ApprovalResponse;
    const request = pendingApprovals.get(response.requestId);

    if (request) {
      // Log to audit database
      auditLogger.logApproval(request, response);

      // Update in-memory state
      request.decision = response.decision;
      request.decidedBy = response.decidedBy;
      request.decidedAt = response.timestamp;

      if (response.decision !== 'pending') {
        pendingApprovals.delete(response.requestId);
      }

      vscode.window.showInformationMessage(
        `${response.decision === 'approved' ? '✅' : '❌'} ${request.agentName}: ${request.title} — ${response.decision}`,
      );
    }
  });

  target.onMessage('EXPORT_AUDIT', () => {
    vscode.commands.executeCommand('agentCommandCenter.exportAuditLog');
  });

  target.onMessage('REQUEST_SYNC', () => {
    target.postMessage({
      type: 'AGENTS_SYNC',
      payload: Array.from(agents.values()),
    });
    target.postMessage({
      type: 'APPROVALS_SYNC',
      payload: Array.from(pendingApprovals.values()),
    });
  });
}

function broadcastToWebviews(
  message: Parameters<MessageTarget['postMessage']>[0],
): void {
  sidebarProvider?.postMessage(message);
  AgentCommandCenterPanel.currentPanel?.postMessage(message);
}
