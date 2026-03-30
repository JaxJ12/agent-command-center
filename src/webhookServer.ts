import express from 'express';
import cors from 'cors';
import type { Server } from 'http';
import type {
  AgentStatusPayload,
  ApprovalRequest,
  TelemetryData,
} from './types.js';

// ============================================================================
// Webhook Server — Receives JSON payloads from external AI agents
// ============================================================================

export type WebhookEventType = 'agent_status' | 'approval_request' | 'telemetry';

export interface WebhookEvent {
  type: WebhookEventType;
  payload: AgentStatusPayload | ApprovalRequest | TelemetryData;
}

export class WebhookServer {
  private _app: express.Application;
  private _server: Server | null = null;
  private _port: number;
  private _eventHandlers: Map<WebhookEventType, ((payload: unknown) => void)[]> = new Map();

  constructor(port: number = 4711) {
    this._port = port;
    this._app = express();
    this._setupMiddleware();
    this._setupRoutes();
  }

  // --------------------------------------------------------------------------
  // Lifecycle
  // --------------------------------------------------------------------------

  /** Start the HTTP server */
  public async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this._server = this._app.listen(this._port, '127.0.0.1', () => {
          console.log(`[Webhook Server] Listening on http://127.0.0.1:${this._port}`);
          resolve();
        });

        this._server.on('error', (err: NodeJS.ErrnoException) => {
          if (err.code === 'EADDRINUSE') {
            reject(new Error(`Port ${this._port} is already in use. Change agentCommandCenter.webhookPort in settings.`));
          } else {
            reject(err);
          }
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /** Stop the HTTP server */
  public async stop(): Promise<void> {
    return new Promise((resolve) => {
      if (this._server) {
        this._server.close(() => {
          console.log('[Webhook Server] Stopped.');
          this._server = null;
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  /** Check if the server is running */
  public get isRunning(): boolean {
    return this._server !== null && this._server.listening;
  }

  /** Get the current port */
  public get port(): number {
    return this._port;
  }

  // --------------------------------------------------------------------------
  // Event system
  // --------------------------------------------------------------------------

  /** Register a handler for a specific webhook event type */
  public on(type: WebhookEventType, handler: (payload: unknown) => void): void {
    const handlers = this._eventHandlers.get(type) || [];
    handlers.push(handler);
    this._eventHandlers.set(type, handlers);
  }

  private _emit(type: WebhookEventType, payload: unknown): void {
    const handlers = this._eventHandlers.get(type) || [];
    for (const handler of handlers) {
      try {
        handler(payload);
      } catch (err) {
        console.error(`[Webhook Server] Handler error for ${type}:`, err);
      }
    }
  }

  // --------------------------------------------------------------------------
  // Express setup
  // --------------------------------------------------------------------------

  private _setupMiddleware(): void {
    this._app.use(cors({ origin: '*' }));
    this._app.use(express.json({ limit: '5mb' }));
  }

  private _setupRoutes(): void {
    // Health check
    this._app.get('/health', (_req, res) => {
      res.json({
        status: 'ok',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      });
    });

    // Agent status updates
    this._app.post('/agent/status', (req, res) => {
      const payload = req.body as AgentStatusPayload;

      if (!payload.agentId || !payload.agentName || !payload.status) {
        res.status(400).json({
          error: 'Missing required fields: agentId, agentName, status',
        });
        return;
      }

      // Ensure timestamp
      if (!payload.timestamp) {
        payload.timestamp = new Date().toISOString();
      }

      console.log(`[Webhook] Agent status: ${payload.agentName} → ${payload.status}`);
      this._emit('agent_status', payload);

      res.json({ received: true, agentId: payload.agentId });
    });

    // HITL Approval requests
    this._app.post('/agent/approval', (req, res) => {
      const payload = req.body as ApprovalRequest;

      if (!payload.requestId || !payload.agentId || !payload.actionType) {
        res.status(400).json({
          error: 'Missing required fields: requestId, agentId, actionType',
        });
        return;
      }

      // Default values
      if (!payload.timestamp) {
        payload.timestamp = new Date().toISOString();
      }
      if (!payload.decision) {
        payload.decision = 'pending';
      }

      console.log(`[Webhook] Approval request: ${payload.agentName} → ${payload.actionType} (${payload.riskLevel})`);
      this._emit('approval_request', payload);

      res.json({ received: true, requestId: payload.requestId });
    });

    // Telemetry data
    this._app.post('/agent/telemetry', (req, res) => {
      const payload = req.body as TelemetryData;

      if (!payload.tokenUsage) {
        res.status(400).json({
          error: 'Missing required field: tokenUsage',
        });
        return;
      }

      if (!payload.timestamp) {
        payload.timestamp = new Date().toISOString();
      }

      console.log(`[Webhook] Telemetry: ${payload.agentId || 'global'} — ${payload.tokenUsage.totalTokens} tokens`);
      this._emit('telemetry', payload);

      res.json({ received: true });
    });

    // List connected agents (for debugging)
    this._app.get('/agents', (_req, res) => {
      res.json({
        message: 'Agent list available via the webview. POST to /agent/status to register agents.',
      });
    });

    // Catch-all 404
    this._app.use((_req, res) => {
      res.status(404).json({
        error: 'Not found',
        availableEndpoints: [
          'GET  /health',
          'POST /agent/status',
          'POST /agent/approval',
          'POST /agent/telemetry',
          'GET  /agents',
        ],
      });
    });
  }
}
