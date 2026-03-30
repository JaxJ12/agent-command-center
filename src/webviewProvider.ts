import * as vscode from 'vscode';
import type { ExtensionToWebviewMessage, WebviewToExtensionMessage } from './types.js';

// ============================================================================
// WebviewProvider — Manages the React webview panel lifecycle and messaging
// ============================================================================

export class AgentCommandCenterProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'agentCommandCenter.mainView';

  private _view?: vscode.WebviewView;
  private _messageHandlers: Map<string, (payload: unknown) => void> = new Map();

  constructor(private readonly _extensionUri: vscode.Uri) {}

  // --------------------------------------------------------------------------
  // vscode.WebviewViewProvider implementation
  // --------------------------------------------------------------------------

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken,
  ): void {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this._extensionUri, 'dist', 'webview'),
      ],
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    // Listen for messages from the React webview
    webviewView.webview.onDidReceiveMessage(
      (message: WebviewToExtensionMessage) => {
        this._handleWebviewMessage(message);
      },
    );

    // Clean up on dispose
    webviewView.onDidDispose(() => {
      this._view = undefined;
    });
  }

  // --------------------------------------------------------------------------
  // Public API — send messages to the webview
  // --------------------------------------------------------------------------

  /** Send a typed message to the React webview */
  public postMessage(message: ExtensionToWebviewMessage): void {
    if (this._view) {
      this._view.webview.postMessage(message);
    }
  }

  /** Register a handler for a specific message type from the webview */
  public onMessage(type: WebviewToExtensionMessage['type'], handler: (payload: unknown) => void): void {
    this._messageHandlers.set(type, handler);
  }

  /** Check if the webview is currently visible/active */
  public get isVisible(): boolean {
    return this._view?.visible ?? false;
  }

  /** Reveal the webview panel */
  public reveal(): void {
    if (this._view) {
      this._view.show(true);
    }
  }

  // --------------------------------------------------------------------------
  // Private helpers
  // --------------------------------------------------------------------------

  private _handleWebviewMessage(message: WebviewToExtensionMessage): void {
    console.log(`[Agent Command Center] Webview message: ${message.type}`);

    const handler = this._messageHandlers.get(message.type);
    if (handler) {
      handler(message.payload);
    }
  }

  private _getHtmlForWebview(webview: vscode.Webview): string {
    // Resolve URIs for the built webview assets
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'dist', 'webview', 'assets', 'index.js'),
    );
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'dist', 'webview', 'assets', 'index.css'),
    );

    // Generate a nonce for the Content Security Policy
    const nonce = getNonce();

    return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta
    http-equiv="Content-Security-Policy"
    content="
      default-src 'none';
      style-src ${webview.cspSource} 'unsafe-inline';
      script-src 'nonce-${nonce}';
      font-src ${webview.cspSource};
      img-src ${webview.cspSource} data: https:;
      connect-src ${webview.cspSource};
    "
  />
  <link rel="stylesheet" href="${styleUri}" />
  <title>Agent Command Center</title>
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

// ============================================================================
// Also support opening as a full WebviewPanel (via command)
// ============================================================================

export class AgentCommandCenterPanel {
  public static currentPanel: AgentCommandCenterPanel | undefined;
  private static readonly _viewType = 'agentCommandCenter.panel';

  private readonly _panel: vscode.WebviewPanel;
  private readonly _extensionUri: vscode.Uri;
  private _disposables: vscode.Disposable[] = [];
  private _messageHandlers: Map<string, (payload: unknown) => void> = new Map();

  private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
    this._panel = panel;
    this._extensionUri = extensionUri;

    this._panel.webview.html = this._getHtmlForWebview(this._panel.webview);

    this._panel.webview.onDidReceiveMessage(
      (message: WebviewToExtensionMessage) => {
        console.log(`[Agent Command Center] Panel message: ${message.type}`);
        const handler = this._messageHandlers.get(message.type);
        if (handler) {
          handler(message.payload);
        }
      },
      null,
      this._disposables,
    );

    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
  }

  /** Create or reveal the panel */
  public static createOrShow(extensionUri: vscode.Uri): AgentCommandCenterPanel {
    const column = vscode.window.activeTextEditor
      ? vscode.window.activeTextEditor.viewColumn
      : undefined;

    if (AgentCommandCenterPanel.currentPanel) {
      AgentCommandCenterPanel.currentPanel._panel.reveal(column);
      return AgentCommandCenterPanel.currentPanel;
    }

    const panel = vscode.window.createWebviewPanel(
      AgentCommandCenterPanel._viewType,
      'Agent Command Center',
      column || vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [
          vscode.Uri.joinPath(extensionUri, 'dist', 'webview'),
        ],
      },
    );

    AgentCommandCenterPanel.currentPanel = new AgentCommandCenterPanel(panel, extensionUri);
    return AgentCommandCenterPanel.currentPanel;
  }

  /** Send a typed message to the webview */
  public postMessage(message: ExtensionToWebviewMessage): void {
    this._panel.webview.postMessage(message);
  }

  /** Register a handler for a specific message type */
  public onMessage(type: WebviewToExtensionMessage['type'], handler: (payload: unknown) => void): void {
    this._messageHandlers.set(type, handler);
  }

  public dispose(): void {
    AgentCommandCenterPanel.currentPanel = undefined;
    this._panel.dispose();
    while (this._disposables.length) {
      const d = this._disposables.pop();
      d?.dispose();
    }
  }

  private _getHtmlForWebview(webview: vscode.Webview): string {
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'dist', 'webview', 'assets', 'index.js'),
    );
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'dist', 'webview', 'assets', 'index.css'),
    );
    const nonce = getNonce();

    return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta
    http-equiv="Content-Security-Policy"
    content="
      default-src 'none';
      style-src ${webview.cspSource} 'unsafe-inline';
      script-src 'nonce-${nonce}';
      font-src ${webview.cspSource};
      img-src ${webview.cspSource} data: https:;
      connect-src ${webview.cspSource};
    "
  />
  <link rel="stylesheet" href="${styleUri}" />
  <title>Agent Command Center</title>
</head>
<body>
  <div id="root"></div>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

// ============================================================================
// Utilities
// ============================================================================

function getNonce(): string {
  let text = '';
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 32; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}
