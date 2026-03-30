import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { AgentStatusPayload, AgentStatus } from '../../../../src/types';
import { AgentWorkstation } from './AgentWorkstation';

// ============================================================================
// SwarmVisualizer — Operations Center workspace with living agents
// ============================================================================

interface SwarmVisualizerProps {
  agents: AgentStatusPayload[];
  onApprove?: (agentId: string) => void;
  onDeny?: (agentId: string) => void;
}

type FilterMode = 'all' | AgentStatus;

const filterOptions: { value: FilterMode; label: string; icon: string }[] = [
  { value: 'all', label: 'All Agents', icon: '👥' },
  { value: 'active', label: 'Working', icon: '⚡' },
  { value: 'waiting_approval', label: 'Needs Review', icon: '🔐' },
  { value: 'error', label: 'Errors', icon: '❌' },
  { value: 'idle', label: 'Idle', icon: '💤' },
  { value: 'completed', label: 'Complete', icon: '✓' },
];

export function SwarmVisualizer({ agents, onApprove, onDeny }: SwarmVisualizerProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);

  const filteredAgents = useMemo(() => {
    if (filter === 'all') return agents;
    return agents.filter((a) => a.status === filter);
  }, [agents, filter]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: agents.length };
    agents.forEach((a) => {
      counts[a.status] = (counts[a.status] || 0) + 1;
    });
    return counts;
  }, [agents]);

  const activeCount = agents.filter((a) => a.status === 'active').length;
  const waitingCount = agents.filter((a) => a.status === 'waiting_approval').length;
  const errorCount = agents.filter((a) => a.status === 'error').length;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Top bar — live status + filters */}
      <div style={{
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid var(--border-default)',
        background: 'var(--bg-secondary)',
        flexShrink: 0,
      }}>
        {/* Live stats */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <LivePulse count={activeCount} label="Working" color="var(--status-active)" />
          {waitingCount > 0 && <LivePulse count={waitingCount} label="Awaiting" color="var(--status-waiting)" />}
          {errorCount > 0 && <LivePulse count={errorCount} label="Errors" color="var(--status-error)" />}
        </div>

        {/* Filter pills */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {filterOptions.map((opt) => {
            const count = statusCounts[opt.value] || 0;
            if (opt.value !== 'all' && count === 0) return null;
            const isActive = filter === opt.value;
            return (
              <motion.button
                key={opt.value}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setFilter(opt.value)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '9999px',
                  border: `1px solid ${isActive ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                  background: isActive ? 'color-mix(in srgb, var(--accent-primary) 12%, transparent)' : 'transparent',
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontSize: '10px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                {opt.icon} {opt.label}
                <span style={{ fontFamily: 'var(--font-mono)', opacity: 0.7 }}>({count})</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Agent grid — the operations floor */}
      <div style={{
        flex: 1,
        overflow: 'auto',
        padding: '24px',
      }}>
        {/* Grid background pattern */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
          gap: '16px',
          maxWidth: 1200,
          margin: '0 auto',
        }}>
          <AnimatePresence mode="popLayout">
            {filteredAgents.map((agent) => (
              <AgentWorkstation
                key={agent.agentId}
                agent={agent}
                agentIndex={agents.indexOf(agent)}
                onApprove={onApprove}
                onDeny={onDeny}
                onViewDetails={(id) => setSelectedAgent(id === selectedAgent ? null : id)}
              />
            ))}
          </AnimatePresence>
        </div>

        {filteredAgents.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              textAlign: 'center',
              padding: '48px',
              color: 'var(--text-muted)',
              fontSize: '13px',
            }}
          >
            No agents match this filter
          </motion.div>
        )}
      </div>

      {/* Selected agent detail panel (slide-in) */}
      <AnimatePresence>
        {selectedAgent && (
          <AgentDetailPanel
            agent={agents.find((a) => a.agentId === selectedAgent)!}
            onClose={() => setSelectedAgent(null)}
            onApprove={onApprove}
            onDeny={onDeny}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================================================
// Sub-components
// ============================================================================

function LivePulse({ count, label, color }: { count: number; label: string; color: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      <motion.div
        animate={{ scale: [1, 1.3, 1], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: color,
          boxShadow: `0 0 6px ${color}`,
        }}
      />
      <span style={{ fontSize: '12px', fontWeight: 700, color, fontFamily: 'var(--font-mono)' }}>
        {count}
      </span>
      <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 500 }}>
        {label}
      </span>
    </div>
  );
}

// ============================================================================
// Full detail side panel
// ============================================================================

function AgentDetailPanel({
  agent,
  onClose,
  onApprove,
  onDeny,
}: {
  agent: AgentStatusPayload;
  onClose: () => void;
  onApprove?: (id: string) => void;
  onDeny?: (id: string) => void;
}) {
  if (!agent) return null;

  const statusColors: Record<AgentStatus, string> = {
    active: 'var(--status-active)',
    idle: 'var(--status-idle)',
    waiting_approval: 'var(--status-waiting)',
    error: 'var(--status-error)',
    completed: 'var(--accent-primary)',
  };

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        width: 340,
        background: 'var(--bg-card)',
        borderLeft: '1px solid var(--border-default)',
        boxShadow: '-4px 0 20px rgba(0,0,0,0.1)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 50,
        overflow: 'auto',
      }}
    >
      {/* Panel header */}
      <div style={{ padding: '16px', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
          Agent Details
        </h3>
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={onClose}
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '16px', fontFamily: 'var(--font-primary)' }}
        >
          ✕
        </motion.button>
      </div>

      {/* Content */}
      <div style={{ padding: '16px', flex: 1, overflow: 'auto' }}>
        {/* Identity */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>{agent.agentName}</div>
          <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: '4px' }}>{agent.model}</div>
          <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: '2px', opacity: 0.6 }}>ID: {agent.agentId}</div>
        </div>

        {/* Status */}
        <DetailSection label="STATUS">
          <span style={{ color: statusColors[agent.status], fontWeight: 600, fontSize: '12px' }}>
            {agent.status.replace('_', ' ').toUpperCase()}
          </span>
        </DetailSection>

        {/* Task */}
        <DetailSection label="CURRENT TASK">
          <div style={{ fontSize: '12px', color: 'var(--text-primary)', lineHeight: 1.5 }}>
            {agent.currentTask || 'None assigned'}
          </div>
        </DetailSection>

        {/* Progress */}
        {agent.progress !== undefined && (
          <DetailSection label="PROGRESS">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--bg-secondary)', overflow: 'hidden' }}>
                <div style={{ width: `${agent.progress}%`, height: '100%', borderRadius: 3, background: `linear-gradient(90deg, ${statusColors[agent.status]}, var(--accent-secondary))` }} />
              </div>
              <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', minWidth: 32 }}>{agent.progress}%</span>
            </div>
          </DetailSection>
        )}

        {/* Token usage */}
        {agent.tokenUsage && (
          <DetailSection label="RESOURCE USAGE">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <StatBox label="Total Tokens" value={`${(agent.tokenUsage.totalTokens / 1000).toFixed(1)}k`} />
              <StatBox label="Cost" value={`$${agent.tokenUsage.estimatedCostUsd?.toFixed(2) || '0.00'}`} />
              <StatBox label="Prompt" value={`${(agent.tokenUsage.promptTokens / 1000).toFixed(1)}k`} />
              <StatBox label="Completion" value={`${(agent.tokenUsage.completionTokens / 1000).toFixed(1)}k`} />
            </div>
          </DetailSection>
        )}

        {/* Collaborators */}
        {agent.collaboratingWith && agent.collaboratingWith.length > 0 && (
          <DetailSection label="COLLABORATING WITH">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {agent.collaboratingWith.map((id) => (
                <span key={id} style={{ fontSize: '9px', fontFamily: 'var(--font-mono)', padding: '2px 8px', borderRadius: '9999px', background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                  {id}
                </span>
              ))}
            </div>
          </DetailSection>
        )}

        {/* Actions */}
        {agent.status === 'waiting_approval' && (
          <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={() => onApprove?.(agent.agentId)}
              style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', color: '#fff', fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-primary)' }}>
              ✓ Approve Action
            </motion.button>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={() => onDeny?.(agent.agentId)}
              style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-primary)' }}>
              ✕ Deny
            </motion.button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function DetailSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: '14px' }}>
      <div style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
        {label}
      </div>
      {children}
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ padding: '8px', borderRadius: '6px', background: 'var(--bg-secondary)', textAlign: 'center' }}>
      <div style={{ fontSize: '14px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{value}</div>
      <div style={{ fontSize: '8px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: '2px' }}>{label}</div>
    </div>
  );
}
