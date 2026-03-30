import initSqlJs, { type Database } from 'sql.js';
import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import type { AuditEntry, ApprovalResponse, ApprovalRequest } from './types.js';

// ============================================================================
// AuditLogger — SQLite-backed audit log for HITL decisions
// ============================================================================

export class AuditLogger {
  private _db: Database | null = null;
  private _dbPath: string;

  constructor(storagePath: string) {
    // Ensure the storage directory exists
    if (!fs.existsSync(storagePath)) {
      fs.mkdirSync(storagePath, { recursive: true });
    }
    this._dbPath = path.join(storagePath, 'audit_log.db');
  }

  // --------------------------------------------------------------------------
  // Lifecycle
  // --------------------------------------------------------------------------

  /** Initialize sql.js and create/open the database */
  public async initialize(): Promise<void> {
    const SQL = await initSqlJs();

    // Load existing database file if it exists
    if (fs.existsSync(this._dbPath)) {
      const fileBuffer = fs.readFileSync(this._dbPath);
      this._db = new SQL.Database(fileBuffer);
      console.log('[AuditLogger] Loaded existing database.');
    } else {
      this._db = new SQL.Database();
      console.log('[AuditLogger] Created new database.');
    }

    this._createTables();
    this._persist();
  }

  /** Persist the database to disk and close */
  public close(): void {
    if (this._db) {
      this._persist();
      this._db.close();
      this._db = null;
      console.log('[AuditLogger] Database closed.');
    }
  }

  // --------------------------------------------------------------------------
  // Logging operations
  // --------------------------------------------------------------------------

  /** Log an approval decision */
  public logApproval(request: ApprovalRequest, response: ApprovalResponse): void {
    this._ensureDb();

    const id = response.requestId + '_' + Date.now();

    this._db!.run(
      `INSERT INTO audit_log (
        id, timestamp, action_type, agent_id, agent_name, description,
        code_snapshot, decision, decided_by, role, metadata_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        response.timestamp,
        request.actionType,
        request.agentId,
        request.agentName,
        request.justification || request.title,
        request.codeSnapshot ? JSON.stringify(request.codeSnapshot) : null,
        response.decision,
        response.decidedBy,
        response.role,
        JSON.stringify({
          requestId: request.requestId,
          riskLevel: request.riskLevel,
          command: request.command,
          targetPath: request.targetPath,
          apiEndpoint: request.apiEndpoint,
          reason: response.reason,
        }),
      ],
    );

    this._persist();
    console.log(`[AuditLogger] Logged ${response.decision} for ${request.requestId}`);
  }

  /** Get all audit entries */
  public getAll(): AuditEntry[] {
    this._ensureDb();

    const results = this._db!.exec(
      'SELECT id, timestamp, action_type, agent_id, agent_name, description, code_snapshot, decision, decided_by, role, metadata_json FROM audit_log ORDER BY timestamp DESC',
    );

    if (results.length === 0) {
      return [];
    }

    return results[0].values.map((row) => ({
      id: row[0] as string,
      timestamp: row[1] as string,
      actionType: row[2] as AuditEntry['actionType'],
      agentId: row[3] as string,
      agentName: row[4] as string,
      description: row[5] as string,
      codeSnapshot: row[6] as string | undefined,
      decision: row[7] as AuditEntry['decision'],
      decidedBy: row[8] as string | undefined,
      role: row[9] as AuditEntry['role'],
      metadataJson: row[10] as string | undefined,
    }));
  }

  /** Get the count of audit entries */
  public getCount(): number {
    this._ensureDb();
    const results = this._db!.exec('SELECT COUNT(*) FROM audit_log');
    return results.length > 0 ? (results[0].values[0][0] as number) : 0;
  }

  /** Export all entries to CSV */
  public async exportToCSV(): Promise<string> {
    const entries = this.getAll();

    const headers = [
      'ID', 'Timestamp', 'Action Type', 'Agent ID', 'Agent Name',
      'Description', 'Decision', 'Decided By', 'Role', 'Metadata',
    ];

    const csvRows = [headers.join(',')];

    for (const entry of entries) {
      const row = [
        this._csvEscape(entry.id),
        this._csvEscape(entry.timestamp),
        this._csvEscape(entry.actionType),
        this._csvEscape(entry.agentId),
        this._csvEscape(entry.agentName),
        this._csvEscape(entry.description),
        this._csvEscape(entry.decision),
        this._csvEscape(entry.decidedBy || ''),
        this._csvEscape(entry.role || ''),
        this._csvEscape(entry.metadataJson || ''),
      ];
      csvRows.push(row.join(','));
    }

    const csv = csvRows.join('\n');

    // Prompt user for save location
    const uri = await vscode.window.showSaveDialog({
      defaultUri: vscode.Uri.file(`audit_log_${new Date().toISOString().slice(0, 10)}.csv`),
      filters: { 'CSV Files': ['csv'] },
    });

    if (uri) {
      fs.writeFileSync(uri.fsPath, csv, 'utf-8');
      vscode.window.showInformationMessage(`Audit log exported to ${uri.fsPath}`);
      return uri.fsPath;
    }

    return '';
  }

  // --------------------------------------------------------------------------
  // Private helpers
  // --------------------------------------------------------------------------

  private _createTables(): void {
    this._db!.run(`
      CREATE TABLE IF NOT EXISTS audit_log (
        id TEXT PRIMARY KEY,
        timestamp TEXT NOT NULL,
        action_type TEXT NOT NULL,
        agent_id TEXT NOT NULL,
        agent_name TEXT NOT NULL,
        description TEXT,
        code_snapshot TEXT,
        decision TEXT NOT NULL,
        decided_by TEXT,
        role TEXT,
        metadata_json TEXT
      )
    `);
  }

  private _persist(): void {
    if (this._db) {
      const data = this._db.export();
      const buffer = Buffer.from(data);
      fs.writeFileSync(this._dbPath, buffer);
    }
  }

  private _ensureDb(): void {
    if (!this._db) {
      throw new Error('[AuditLogger] Database not initialized. Call initialize() first.');
    }
  }

  private _csvEscape(value: string): string {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }
}
