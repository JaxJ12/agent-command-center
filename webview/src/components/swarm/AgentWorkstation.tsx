import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { AgentStatusPayload, AgentStatus } from '../../../../src/types';
import { AgentAvatar } from './PixelAgent';

// ============================================================================
// AgentWorkstation — Professional ops center agent station with hover details
// ============================================================================

interface AgentWorkstationProps {
  agent: AgentStatusPayload;
  agentIndex: number;
  onApprove?: (agentId: string) => void;
  onDeny?: (agentId: string) => void;
  onViewDetails?: (agentId: string) => void;
}

const statusLabels: Record<AgentStatus, string> = {
  active: '● Working',
  idle: '○ Idle',
  waiting_approval: '◉ Awaiting Review',
  error: '✕ Error',
  completed: '✓ Complete',
};

const statusColors: Record<AgentStatus, string> = {
  active: 'var(--status-active)',
  idle: 'var(--status-idle)',
  waiting_approval: 'var(--status-waiting)',
  error: 'var(--status-error)',
  completed: 'var(--accent-primary)',
};

function getThoughts(agent: AgentStatusPayload): string[] {
  if (agent.status === 'active') {
    return [
      `Working on: ${agent.currentTask}`,
      `Processing ${agent.tokenUsage?.totalTokens?.toLocaleString() || 0} tokens`,
      `${agent.progress || 0}% through current task`,
      `Estimated cost: $${agent.tokenUsage?.estimatedCostUsd?.toFixed(2) || '0.00'}`,
    ];
  }
  if (agent.status === 'waiting_approval') {
    return [
      `⏸ Paused — requires human decision`,
      `Task: ${agent.currentTask}`,
      `Approval needed before continuing`,
    ];
  }
  if (agent.status === 'error') {
    return [
      `Failed: ${agent.currentTask}`,
      `Needs manual review or retry`,
    ];
  }
  if (agent.status === 'completed') {
    return [
      `Finished: ${agent.currentTask}`,
      `Used ${(agent.tokenUsage?.totalTokens || 0).toLocaleString()} tokens ($${agent.tokenUsage?.estimatedCostUsd?.toFixed(2) || '0.00'})`,
    ];
  }
  return [`Standing by for assignment`];
}

export function AgentWorkstation({ agent, agentIndex, onApprove, onDeny, onViewDetails }: AgentWorkstationProps) {
  const [isHovered, setIsHovered] = useState(false);
  const thoughts = getThoughts(agent);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ delay: agentIndex * 0.06 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'relative',
        background: 'var(--bg-card)',
        border: `1px solid ${isHovered ? statusColors[agent.status] : 'var(--border-default)'}`,
        borderRadius: 'var(--border-radius)',
        padding: '16px',
        cursor: 'pointer',
        boxShadow: isHovered ? 'var(--shadow-elevated)' : 'var(--shadow-card)',
        transition: 'border-color 0.2s, box-shadow 0.2s',
        minWidth: 160,
      }}
    >
      {/* Hover detail panel */}
      <AnimatePresence>
        {isHovered && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            style={{
              position: 'absolute',
              bottom: '100%',
              left: '50%',
              transform: 'translateX(-50%)',
              marginBottom: '10px',
              width: 300,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--border-radius)',
              boxShadow: 'var(--shadow-elevated)',
              padding: '16px',
              zIndex: 200,
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px', paddingBottom: '10px', borderBottom: '1px solid var(--border-subtle)' }}>
              <AgentAvatar status={agent.status} agentIndex={agentIndex} size={36} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {agent.agentName}
                </div>
                <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                  {agent.model || 'Unknown model'}
                </div>
              </div>
              <span style={{
                fontSize: '9px', fontWeight: 700, padding: '3px 8px', borderRadius: '9999px',
                background: `color-mix(in srgb, ${statusColors[agent.status]} 15%, transparent)`,
                color: statusColors[agent.status],
                textTransform: 'uppercase', letterSpacing: '0.04em',
              }}>
                {agent.status.replace('_', ' ')}
              </span>
            </div>

            {/* Current task */}
            <div style={{
              padding: '8px 10px', borderRadius: '6px',
              background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)',
              marginBottom: '10px',
            }}>
              <div style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '3px' }}>
                Current Task
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                {agent.currentTask || 'No active task'}
              </div>
            </div>

            {/* Thought process */}
            <div style={{ marginBottom: '10px' }}>
              <div style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
                💭 Agent Reasoning
              </div>
              {thoughts.map((thought, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  style={{
                    fontSize: '10px', color: 'var(--text-secondary)', padding: '3px 0 3px 10px',
                    fontFamily: 'var(--font-mono)', borderLeft: '2px solid var(--accent-primary)',
                    marginBottom: '2px', lineHeight: 1.4,
                  }}
                >
                  {thought}
                </motion.div>
              ))}
            </div>

            {/* Progress */}
            {agent.progress !== undefined && agent.progress > 0 && (
              <div style={{ marginBottom: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontSize: '9px', fontWeight: 700, color: 'var(--text-muted)' }}>PROGRESS</span>
                  <span style={{ fontSize: '9px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{agent.progress}%</span>
                </div>
                <div style={{ width: '100%', height: 5, borderRadius: 3, background: 'var(--bg-secondary)', overflow: 'hidden' }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${agent.progress}%` }}
                    transition={{ duration: 0.5 }}
                    style={{ height: '100%', borderRadius: 3, background: `linear-gradient(90deg, ${statusColors[agent.status]}, var(--accent-secondary))` }}
                  />
                </div>
              </div>
            )}

            {/* Stats row */}
            {agent.tokenUsage && (
              <div style={{ display: 'flex', gap: '12px', fontSize: '10px', marginBottom: '12px', padding: '6px 0', borderTop: '1px solid var(--border-subtle)' }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: '8px', textTransform: 'uppercase', marginBottom: '1px' }}>Tokens</div>
                  <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{(agent.tokenUsage.totalTokens / 1000).toFixed(1)}k</div>
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: '8px', textTransform: 'uppercase', marginBottom: '1px' }}>Cost</div>
                  <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', fontWeight: 600 }}>${agent.tokenUsage.estimatedCostUsd?.toFixed(2) || '0.00'}</div>
                </div>
                {agent.collaboratingWith && agent.collaboratingWith.length > 0 && (
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: '8px', textTransform: 'uppercase', marginBottom: '1px' }}>Links</div>
                    <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>{agent.collaboratingWith.length} agents</div>
                  </div>
                )}
              </div>
            )}

            {/* Management actions */}
            <div style={{ display: 'flex', gap: '6px' }}>
              {agent.status === 'waiting_approval' && (
                <>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                    onClick={(e) => { e.stopPropagation(); onApprove?.(agent.agentId); }}
                    style={{ flex: 1, padding: '7px 0', borderRadius: '6px', border: 'none', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', color: '#fff', fontSize: '11px', fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-primary)' }}>
                    ✓ Approve
                  </motion.button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                    onClick={(e) => { e.stopPropagation(); onDeny?.(agent.agentId); }}
                    style={{ flex: 1, padding: '7px 0', borderRadius: '6px', border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '11px', fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-primary)' }}>
                    ✕ Deny
                  </motion.button>
                </>
              )}
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={(e) => { e.stopPropagation(); onViewDetails?.(agent.agentId); }}
                style={{
                  flex: agent.status !== 'waiting_approval' ? 1 : undefined,
                  padding: '7px 12px', borderRadius: '6px', border: '1px solid var(--border-default)',
                  background: 'var(--bg-secondary)', color: 'var(--text-secondary)',
                  fontSize: '11px', fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-primary)',
                }}>
                View Full Details
              </motion.button>
            </div>

            {/* Arrow */}
            <div style={{
              position: 'absolute', bottom: -6, left: '50%',
              transform: 'translateX(-50%) rotate(45deg)',
              width: 12, height: 12, background: 'var(--bg-elevated)',
              borderRight: '1px solid var(--border-default)',
              borderBottom: '1px solid var(--border-default)',
            }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Card content: avatar + info */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
        {/* Avatar with breathing animation */}
        <motion.div
          animate={
            agent.status === 'active'
              ? { y: [0, -3, 0] }
              : agent.status === 'idle'
              ? { y: [0, 2, 0] }
              : {}
          }
          transition={{
            duration: agent.status === 'active' ? 2 : 4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <AgentAvatar status={agent.status} agentIndex={agentIndex} size={52} />
        </motion.div>

        {/* Name */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {agent.agentName}
          </div>
          <div style={{ fontSize: '9px', color: statusColors[agent.status], fontWeight: 600, marginTop: '3px' }}>
            {statusLabels[agent.status]}
          </div>
        </div>

        {/* Mini progress bar */}
        {agent.progress !== undefined && agent.progress > 0 && (
          <div style={{ width: '100%' }}>
            <div style={{ width: '100%', height: 3, borderRadius: 2, background: 'var(--bg-secondary)', overflow: 'hidden' }}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${agent.progress}%` }}
                transition={{ duration: 0.8 }}
                style={{ height: '100%', borderRadius: 2, background: `linear-gradient(90deg, ${statusColors[agent.status]}, var(--accent-secondary))` }}
              />
            </div>
            <div style={{ fontSize: '8px', color: 'var(--text-muted)', textAlign: 'right', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>
              {agent.progress}%
            </div>
          </div>
        )}
      </div>

      {/* Waiting approval pulse ring */}
      {agent.status === 'waiting_approval' && (
        <motion.div
          animate={{ opacity: [0, 0.3, 0], scale: [0.95, 1.05, 0.95] }}
          transition={{ duration: 2, repeat: Infinity }}
          style={{
            position: 'absolute', inset: -2, borderRadius: 'calc(var(--border-radius) + 2px)',
            border: '2px solid var(--status-warning)', pointerEvents: 'none',
          }}
        />
      )}
    </motion.div>
  );
}
