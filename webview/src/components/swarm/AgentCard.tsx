import { motion } from 'framer-motion';
import type { AgentStatusPayload, AgentStatus } from '../../../../src/types';

// ============================================================================
// AgentCard — Individual agent display card
// ============================================================================

interface AgentCardProps {
  agent: AgentStatusPayload;
  isSelected?: boolean;
  onClick?: () => void;
}

const statusConfig: Record<AgentStatus, { color: string; label: string; bgColor: string }> = {
  active: { color: 'var(--status-active)', label: 'Active', bgColor: 'rgba(34, 197, 94, 0.1)' },
  idle: { color: 'var(--status-idle)', label: 'Idle', bgColor: 'rgba(148, 163, 184, 0.1)' },
  waiting_approval: { color: 'var(--status-waiting)', label: 'Awaiting Approval', bgColor: 'rgba(245, 158, 11, 0.1)' },
  error: { color: 'var(--status-error)', label: 'Error', bgColor: 'rgba(239, 68, 68, 0.1)' },
  completed: { color: 'var(--accent-primary)', label: 'Completed', bgColor: 'rgba(59, 130, 246, 0.1)' },
};

export function AgentCard({ agent, isSelected, onClick }: AgentCardProps) {
  const status = statusConfig[agent.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={{ y: -2, boxShadow: 'var(--shadow-elevated)' }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      style={{
        padding: '16px',
        borderRadius: 'var(--border-radius)',
        background: 'var(--bg-card)',
        border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-default)'}`,
        boxShadow: isSelected ? '0 0 0 2px color-mix(in srgb, var(--accent-primary) 20%, transparent)' : 'var(--shadow-card)',
        cursor: 'pointer',
        transition: 'border-color 0.2s ease',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top row: Name + Status LED */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <motion.div
            animate={{
              boxShadow: agent.status === 'active'
                ? [`0 0 3px ${status.color}`, `0 0 10px ${status.color}`, `0 0 3px ${status.color}`]
                : `0 0 3px ${status.color}`,
            }}
            transition={agent.status === 'active' ? { repeat: Infinity, duration: 1.5 } : {}}
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: status.color,
              flexShrink: 0,
            }}
          />
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
            {agent.agentName}
          </span>
        </div>
        <span
          style={{
            fontSize: '9px',
            fontWeight: 600,
            padding: '2px 8px',
            borderRadius: '9999px',
            background: status.bgColor,
            color: status.color,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}
        >
          {status.label}
        </span>
      </div>

      {/* Model badge */}
      {agent.model && (
        <div
          style={{
            fontSize: '10px',
            color: 'var(--text-muted)',
            marginBottom: '8px',
            fontFamily: 'var(--font-mono)',
          }}
        >
          {agent.model}
        </div>
      )}

      {/* Current task */}
      {agent.currentTask && (
        <div
          style={{
            fontSize: '11px',
            color: 'var(--text-secondary)',
            marginBottom: '10px',
            lineHeight: 1.4,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {agent.currentTask}
        </div>
      )}

      {/* Progress bar */}
      {agent.progress !== undefined && agent.progress > 0 && (
        <div style={{ marginBottom: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
            <span style={{ fontSize: '9px', color: 'var(--text-muted)', fontWeight: 600 }}>PROGRESS</span>
            <span style={{ fontSize: '9px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {agent.progress}%
            </span>
          </div>
          <div
            style={{
              width: '100%',
              height: 4,
              borderRadius: 2,
              background: 'var(--bg-secondary)',
              overflow: 'hidden',
            }}
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${agent.progress}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              style={{
                height: '100%',
                borderRadius: 2,
                background: agent.progress === 100
                  ? 'var(--accent-primary)'
                  : `linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))`,
              }}
            />
          </div>
        </div>
      )}

      {/* Token usage row */}
      {agent.tokenUsage && (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
          <span style={{ color: 'var(--text-muted)' }}>
            {(agent.tokenUsage.totalTokens / 1000).toFixed(1)}k tokens
          </span>
          {agent.tokenUsage.estimatedCostUsd !== undefined && (
            <span style={{ color: 'var(--accent-primary)', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
              ${agent.tokenUsage.estimatedCostUsd.toFixed(2)}
            </span>
          )}
        </div>
      )}

      {/* Collaboration indicator */}
      {agent.collaboratingWith && agent.collaboratingWith.length > 0 && (
        <div
          style={{
            marginTop: '8px',
            padding: '4px 0',
            borderTop: '1px solid var(--border-subtle)',
            fontSize: '9px',
            color: 'var(--text-muted)',
          }}
        >
          🔗 Linked to {agent.collaboratingWith.length} agent{agent.collaboratingWith.length > 1 ? 's' : ''}
        </div>
      )}
    </motion.div>
  );
}
