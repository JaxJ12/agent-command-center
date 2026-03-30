import type {
  AgentStatusPayload,
  ApprovalRequest,
  TelemetryData,
} from '../../../src/types';

// ============================================================================
// Mock Data — Rich fake data for development and demo
// ============================================================================

export const mockAgents: AgentStatusPayload[] = [
  {
    agentId: 'agent-001',
    agentName: 'CodeGen Alpha',
    model: 'Claude Opus 4',
    status: 'active',
    currentTask: 'Refactoring authentication module',
    progress: 67,
    tokenUsage: {
      promptTokens: 12450,
      completionTokens: 8320,
      totalTokens: 20770,
      estimatedCostUsd: 0.62,
    },
    collaboratingWith: ['agent-002', 'agent-004'],
    timestamp: new Date(Date.now() - 30000).toISOString(),
  },
  {
    agentId: 'agent-002',
    agentName: 'TestBot Prime',
    model: 'GPT-4o',
    status: 'active',
    currentTask: 'Generating unit tests for auth module',
    progress: 42,
    tokenUsage: {
      promptTokens: 8900,
      completionTokens: 5100,
      totalTokens: 14000,
      estimatedCostUsd: 0.35,
    },
    collaboratingWith: ['agent-001'],
    timestamp: new Date(Date.now() - 15000).toISOString(),
  },
  {
    agentId: 'agent-003',
    agentName: 'DocWriter',
    model: 'Gemini 2.5 Pro',
    status: 'idle',
    currentTask: 'Waiting for code changes to document',
    progress: 0,
    tokenUsage: {
      promptTokens: 3200,
      completionTokens: 1800,
      totalTokens: 5000,
      estimatedCostUsd: 0.08,
    },
    collaboratingWith: [],
    timestamp: new Date(Date.now() - 120000).toISOString(),
  },
  {
    agentId: 'agent-004',
    agentName: 'SecurityScan',
    model: 'Claude Sonnet 4',
    status: 'waiting_approval',
    currentTask: 'Requesting permission to scan /etc/shadow',
    progress: 15,
    tokenUsage: {
      promptTokens: 6700,
      completionTokens: 2200,
      totalTokens: 8900,
      estimatedCostUsd: 0.18,
    },
    collaboratingWith: ['agent-001'],
    timestamp: new Date(Date.now() - 5000).toISOString(),
  },
  {
    agentId: 'agent-005',
    agentName: 'DeployBot',
    model: 'GPT-4o Mini',
    status: 'error',
    currentTask: 'Failed: Docker build timeout',
    progress: 88,
    tokenUsage: {
      promptTokens: 15200,
      completionTokens: 9800,
      totalTokens: 25000,
      estimatedCostUsd: 0.45,
    },
    collaboratingWith: [],
    timestamp: new Date(Date.now() - 60000).toISOString(),
  },
  {
    agentId: 'agent-006',
    agentName: 'DataPipeline',
    model: 'Gemini 2.5 Flash',
    status: 'completed',
    currentTask: 'ETL migration complete',
    progress: 100,
    tokenUsage: {
      promptTokens: 22000,
      completionTokens: 14500,
      totalTokens: 36500,
      estimatedCostUsd: 0.52,
    },
    collaboratingWith: ['agent-002'],
    timestamp: new Date(Date.now() - 300000).toISOString(),
  },
];

export const mockApprovals: ApprovalRequest[] = [
  {
    requestId: 'req-001',
    agentId: 'agent-004',
    agentName: 'SecurityScan',
    actionType: 'terminal_command',
    riskLevel: 'critical',
    title: 'Execute privileged system scan',
    justification:
      'The security audit requires scanning system files to detect potential vulnerabilities in file permissions. This is a read-only operation that will not modify any system files. The scan targets /etc/shadow to verify password hash strength compliance with the organization security policy.',
    command: 'sudo cat /etc/shadow | awk -F: \'{ print $1, $2 }\'',
    requiredRole: 'admin',
    decision: 'pending',
    timestamp: new Date(Date.now() - 5000).toISOString(),
  },
  {
    requestId: 'req-002',
    agentId: 'agent-001',
    agentName: 'CodeGen Alpha',
    actionType: 'file_write',
    riskLevel: 'high',
    title: 'Overwrite authentication middleware',
    justification:
      'The current auth middleware has a critical JWT validation bug that allows token reuse after expiration. This change implements proper token expiry checking with a 5-minute clock skew tolerance.',
    codeSnapshot: {
      filePath: 'src/middleware/auth.ts',
      language: 'typescript',
      before: `export function validateToken(token: string) {
  const decoded = jwt.decode(token);
  return decoded !== null;
}`,
      after: `export function validateToken(token: string) {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!, {
      clockTolerance: 300, // 5 min skew
      algorithms: ['HS256'],
    });
    return { valid: true, payload: decoded };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}`,
    },
    requiredRole: 'reviewer',
    decision: 'pending',
    timestamp: new Date(Date.now() - 45000).toISOString(),
  },
  {
    requestId: 'req-003',
    agentId: 'agent-005',
    agentName: 'DeployBot',
    actionType: 'deployment',
    riskLevel: 'high',
    title: 'Deploy to staging environment',
    justification:
      'All unit and integration tests have passed. The staging deployment will enable QA team to begin acceptance testing of the new auth module. Rollback plan: revert to Docker image tag v2.3.1.',
    apiEndpoint: 'POST https://deploy.internal/api/v1/staging/release',
    requiredRole: 'admin',
    decision: 'pending',
    timestamp: new Date(Date.now() - 120000).toISOString(),
  },
  {
    requestId: 'req-004',
    agentId: 'agent-002',
    agentName: 'TestBot Prime',
    actionType: 'file_write',
    riskLevel: 'medium',
    title: 'Add integration test suite',
    justification:
      'Creating comprehensive integration tests for the payment processing module. Tests will use mocked Stripe API endpoints and verify idempotency key handling.',
    codeSnapshot: {
      filePath: 'tests/integration/payment.test.ts',
      language: 'typescript',
      before: '// No existing tests',
      after: `describe('Payment Processing', () => {
  it('should handle successful payment', async () => {
    const result = await processPayment({
      amount: 2999,
      currency: 'usd',
      idempotencyKey: 'test-key-001',
    });
    expect(result.status).toBe('succeeded');
  });

  it('should reject duplicate idempotency keys', async () => {
    await expect(processPayment({
      amount: 2999,
      currency: 'usd',
      idempotencyKey: 'test-key-001', // duplicate
    })).rejects.toThrow('IdempotencyError');
  });
});`,
    },
    requiredRole: 'reviewer',
    decision: 'pending',
    timestamp: new Date(Date.now() - 200000).toISOString(),
  },
];

export const mockTelemetry: TelemetryData = {
  tokenUsage: {
    promptTokens: 68450,
    completionTokens: 41720,
    totalTokens: 110170,
    estimatedCostUsd: 2.20,
  },
  executionTimeMs: 342000,
  requestCount: 47,
  errorCount: 3,
  timestamp: new Date().toISOString(),
};

export const mockAgentTelemetry: TelemetryData[] = mockAgents.map((agent) => ({
  agentId: agent.agentId,
  tokenUsage: agent.tokenUsage || {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    estimatedCostUsd: 0,
  },
  executionTimeMs: Math.floor(Math.random() * 120000) + 10000,
  requestCount: Math.floor(Math.random() * 20) + 1,
  errorCount: agent.status === 'error' ? Math.floor(Math.random() * 5) + 1 : 0,
  timestamp: agent.timestamp,
}));
