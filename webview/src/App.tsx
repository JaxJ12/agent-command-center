import { useCallback, useEffect, useState } from 'react';
import { useVSCodeAPI } from './hooks/useVSCodeAPI';
import { ThemeProvider } from './context/ThemeContext';
import { CommandCenterFloor } from './components/swarm/CommandCenterFloor';
import { AgentRosterOverlay } from './components/swarm/AgentRosterOverlay';
import { mockAgents, mockApprovals } from './mock/mockData';
import type {
  AgentStatusPayload,
  ApprovalRequest,
  ExtensionToWebviewMessage,
  ThemeName,
} from '../../src/types';

// ============================================================================
// Agent Command Center — Root App Component (Single-View Floor Sim)
// ============================================================================

function App() {
  // Application State
  const [agents, setAgents] = useState<AgentStatusPayload[]>(mockAgents);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>(mockApprovals);
  
  // UI State
  const [isRosterOpen, setIsRosterOpen] = useState(false);
  
  // Handle messages from VS Code extension host
  const handleMessage = useCallback((message: ExtensionToWebviewMessage) => {
    switch (message.type) {
      case 'AGENT_UPDATE': {
        setAgents((prev) => {
          const idx = prev.findIndex((a) => a.agentId === message.payload.agentId);
          if (idx >= 0) {
            const updated = [...prev];
            updated[idx] = message.payload;
            return updated;
          }
          return [...prev, message.payload];
        });
        break;
      }
      case 'AGENTS_SYNC':
        if (message.payload.length > 0) {
          setAgents(message.payload);
        }
        break;
      case 'APPROVAL_REQUEST':
        setApprovals((prev) => [message.payload, ...prev]);
        break;
      case 'APPROVALS_SYNC':
        if (message.payload.length > 0) {
          setApprovals(message.payload);
        }
        break;
    }
  }, []);

  const { postMessage } = useVSCodeAPI({ onMessage: handleMessage });

  // Notify extension we're ready
  useEffect(() => {
    postMessage({ type: 'WEBVIEW_READY', payload: null });
  }, [postMessage]);

  const handleThemeChange = useCallback(
    (theme: ThemeName) => {
      postMessage({ type: 'THEME_CHANGE', payload: { theme } });
    },
    [postMessage],
  );

  // Approval handlers mapping
  const handleApprove = useCallback(
    (requestId: string) => {
      setApprovals((prev) =>
        prev.map((a) =>
          a.requestId === requestId
            ? { ...a, decision: 'approved' as const, decidedBy: 'admin', decidedAt: new Date().toISOString() }
            : a,
        ),
      );
      postMessage({
        type: 'APPROVAL_RESPONSE',
        payload: {
          requestId,
          decision: 'approved',
          decidedBy: 'admin',
          role: 'admin',
          timestamp: new Date().toISOString(),
        },
      });
    },
    [postMessage],
  );

  const handleDeny = useCallback(
    (requestId: string) => {
      setApprovals((prev) =>
        prev.map((a) =>
          a.requestId === requestId
            ? { ...a, decision: 'denied' as const, decidedBy: 'admin', decidedAt: new Date().toISOString() }
            : a,
        ),
      );
      postMessage({
        type: 'APPROVAL_RESPONSE',
        payload: {
          requestId,
          decision: 'denied',
          decidedBy: 'admin',
          role: 'admin',
          timestamp: new Date().toISOString(),
        },
      });
    },
    [postMessage],
  );

  // Swarm-level approve/deny: find the approval request matching the agent
  const handleSwarmApprove = useCallback(
    (agentId: string) => {
      const match = approvals.find((a) => a.agentId === agentId && a.decision === 'pending');
      if (match) handleApprove(match.requestId);
      setAgents((prev) =>
        prev.map((a) => a.agentId === agentId ? { ...a, status: 'active' as const } : a),
      );
    },
    [approvals, handleApprove],
  );

  const handleSwarmDeny = useCallback(
    (agentId: string) => {
      const match = approvals.find((a) => a.agentId === agentId && a.decision === 'pending');
      if (match) handleDeny(match.requestId);
      setAgents((prev) =>
        prev.map((a) => a.agentId === agentId ? { ...a, status: 'idle' as const } : a),
      );
    },
    [approvals, handleDeny],
  );

  return (
    <ThemeProvider initialTheme="minimalistic" onThemeChange={handleThemeChange}>
      <div
        style={{
          width: '100vw',
          height: '100vh',
          background: 'var(--bg-primary)',
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-primary)',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* Full-screen floor simulation */}
        <CommandCenterFloor
          agents={agents}
          onApprove={handleSwarmApprove}
          onDeny={handleSwarmDeny}
          onToggleRoster={() => setIsRosterOpen(!isRosterOpen)}
        />

        {/* Global UI Overlays */}
        <AgentRosterOverlay 
          isOpen={isRosterOpen} 
          onClose={() => setIsRosterOpen(false)} 
          agents={agents}
          setAgents={setAgents}
        />
      </div>
    </ThemeProvider>
  );
}

export default App;
