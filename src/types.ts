// ============================================================================
// Agent Command Center — Core Type Definitions
// ============================================================================

/** Status of an individual agent in the swarm */
export type AgentStatus = 'active' | 'idle' | 'waiting_approval' | 'error' | 'completed';

/** Risk level for HITL approval requests */
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

/** Type of action requiring HITL approval */
export type ActionType = 'terminal_command' | 'file_write' | 'file_delete' | 'api_call' | 'deployment' | 'network_request';

/** RBAC roles for approval decisions */
export type UserRole = 'admin' | 'reviewer' | 'observer';

/** Decision made on an approval request */
export type ApprovalDecision = 'approved' | 'denied' | 'pending';

/** Available UI themes */
export type ThemeName = 'minimalistic' | 'glassmorphism' | 'skeumorphism' | 'retro' | 'cyberpunk';

// ============================================================================
// Agent Payloads (received via webhook)
// ============================================================================

/** Payload sent by an external agent to report its status */
export interface AgentStatusPayload {
  agentId: string;
  agentName: string;
  model?: string;
  status: AgentStatus;
  currentTask?: string;
  progress?: number; // 0-100
  tokenUsage?: TokenUsage;
  collaboratingWith?: string[]; // array of agentIds
  thoughts?: string[];
  metadata?: Record<string, unknown>;
  timestamp: string; // ISO 8601
}

/** Token usage metrics for a single agent */
export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd?: number;
}

/** Telemetry data for an agent or the swarm */
export interface TelemetryData {
  agentId?: string; // null = global swarm telemetry
  tokenUsage: TokenUsage;
  executionTimeMs: number;
  requestCount: number;
  errorCount: number;
  timestamp: string;
}

// ============================================================================
// HITL Approval System
// ============================================================================

/** An approval request routed to the HITL queue */
export interface ApprovalRequest {
  requestId: string;
  agentId: string;
  agentName: string;
  actionType: ActionType;
  riskLevel: RiskLevel;
  title: string;
  justification: string; // plain-English explanation
  codeSnapshot?: CodeDiff;
  command?: string; // for terminal commands
  targetPath?: string; // for file operations
  apiEndpoint?: string; // for API calls
  requiredRole: UserRole;
  decision: ApprovalDecision;
  decidedBy?: string;
  decidedAt?: string;
  timestamp: string;
}

/** Code diff for approval review */
export interface CodeDiff {
  filePath: string;
  language: string;
  before: string;
  after: string;
}

/** Response to an approval request */
export interface ApprovalResponse {
  requestId: string;
  decision: 'approved' | 'denied';
  decidedBy: string;
  role: UserRole;
  reason?: string;
  timestamp: string;
}

// ============================================================================
// Audit Logging
// ============================================================================

/** Entry in the audit log database */
export interface AuditEntry {
  id: string;
  timestamp: string;
  actionType: ActionType;
  agentId: string;
  agentName: string;
  description: string;
  codeSnapshot?: string; // JSON serialized CodeDiff
  decision: ApprovalDecision;
  decidedBy?: string;
  role?: UserRole;
  metadataJson?: string;
}

// ============================================================================
// Message Protocol (Extension Host ↔ Webview)
// ============================================================================

export type ExtensionToWebviewMessage =
  | { type: 'AGENT_UPDATE'; payload: AgentStatusPayload }
  | { type: 'APPROVAL_REQUEST'; payload: ApprovalRequest }
  | { type: 'TELEMETRY_UPDATE'; payload: TelemetryData }
  | { type: 'AGENTS_SYNC'; payload: AgentStatusPayload[] }
  | { type: 'APPROVALS_SYNC'; payload: ApprovalRequest[] }
  | { type: 'SERVER_STATUS'; payload: { running: boolean; port: number } }
  | { type: 'THEME_CHANGED'; payload: { theme: ThemeName } }
  | { type: 'EXPORT_COMPLETE'; payload: { filePath: string; success: boolean } };

export type WebviewToExtensionMessage =
  | { type: 'APPROVAL_RESPONSE'; payload: ApprovalResponse }
  | { type: 'THEME_CHANGE'; payload: { theme: ThemeName } }
  | { type: 'EXPORT_AUDIT'; payload: { format: 'csv' } }
  | { type: 'WEBVIEW_READY'; payload: null }
  | { type: 'REQUEST_SYNC'; payload: null };
