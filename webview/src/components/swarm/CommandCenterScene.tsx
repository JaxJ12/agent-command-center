import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { AgentStatusPayload, AgentStatus } from '../../../../src/types';

// ============================================================================
// CommandCenterScene — An immersive animated workspace where agents sit at
// desks, type on monitors, think, sleep, and raise their hands for help.
// Hover any agent to see their live thought process and manage them.
// ============================================================================

interface CommandCenterSceneProps {
  agents: AgentStatusPayload[];
  onApprove?: (agentId: string) => void;
  onDeny?: (agentId: string) => void;
}

// Agent color palettes — each agent gets unique colors
const palettes = [
  { skin: '#f0c8a0', hair: '#3a2718', shirt: '#3b82f6', pants: '#1e3a5f' },
  { skin: '#d4a574', hair: '#1a1a2e', shirt: '#22c55e', pants: '#14532d' },
  { skin: '#f5d0b0', hair: '#8b4513', shirt: '#a855f7', pants: '#4c1d95' },
  { skin: '#e8b88a', hair: '#c0392b', shirt: '#f59e0b', pants: '#78350f' },
  { skin: '#f0c8a0', hair: '#2c1810', shirt: '#ef4444', pants: '#7f1d1d' },
  { skin: '#d4a574', hair: '#f39c12', shirt: '#06b6d4', pants: '#164e63' },
  { skin: '#f5d0b0', hair: '#6c3483', shirt: '#ec4899', pants: '#831843' },
  { skin: '#e8b88a', hair: '#2e4053', shirt: '#14b8a6', pants: '#134e4a' },
];

export function CommandCenterScene({ agents, onApprove, onDeny }: CommandCenterSceneProps) {
  const [hoveredAgent, setHoveredAgent] = useState<string | null>(null);
  const hoveredData = agents.find((a) => a.agentId === hoveredAgent);

  return (
    <div style={{
      width: '100%', height: '100%', overflow: 'auto',
      background: 'var(--bg-primary)',
      position: 'relative',
    }}>
      {/* Room floor / scene background */}
      <div style={{
        position: 'relative',
        width: '100%',
        minHeight: '100%',
        padding: '20px 24px',
      }}>
        {/* Status bar */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '16px',
          marginBottom: '20px', padding: '10px 16px',
          background: 'var(--bg-card)', borderRadius: 'var(--border-radius)',
          border: '1px solid var(--border-default)',
        }}>
          <StatusDot color="var(--status-active)" label="Working" count={agents.filter(a => a.status === 'active').length} />
          <StatusDot color="var(--status-waiting)" label="Needs You" count={agents.filter(a => a.status === 'waiting_approval').length} />
          <StatusDot color="var(--status-error)" label="Errors" count={agents.filter(a => a.status === 'error').length} />
          <StatusDot color="var(--status-idle)" label="Idle" count={agents.filter(a => a.status === 'idle').length} />
          <div style={{ flex: 1 }} />
          <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {agents.length} agents on the floor
          </span>
        </div>

        {/* The desks — arranged in a row/grid like a real office */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          justifyContent: 'center',
          perspective: '800px',
        }}>
          {agents.map((agent, i) => (
            <AgentStation
              key={agent.agentId}
              agent={agent}
              palette={palettes[i % palettes.length]}
              index={i}
              isHovered={hoveredAgent === agent.agentId}
              onHover={() => setHoveredAgent(agent.agentId)}
              onLeave={() => setHoveredAgent(null)}
              onApprove={onApprove}
              onDeny={onDeny}
            />
          ))}
        </div>
      </div>

      {/* Floating detail panel when hovering */}
      <AnimatePresence>
        {hoveredData && (
          <HoverPanel
            agent={hoveredData}
            onApprove={onApprove}
            onDeny={onDeny}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================================================
// AgentStation — A single desk with animated character
// ============================================================================

interface AgentStationProps {
  agent: AgentStatusPayload;
  palette: typeof palettes[0];
  index: number;
  isHovered: boolean;
  onHover: () => void;
  onLeave: () => void;
  onApprove?: (id: string) => void;
  onDeny?: (id: string) => void;
}

function AgentStation({ agent, palette, index, isHovered, onHover, onLeave }: AgentStationProps) {
  const s = agent.status;
  const deskWidth = 160;
  const deskHeight = 200;

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.4 }}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      style={{
        width: deskWidth,
        height: deskHeight,
        position: 'relative',
        cursor: 'pointer',
      }}
    >
      <svg viewBox="0 0 160 200" width={deskWidth} height={deskHeight}>
        {/* ===== DESK ===== */}
        {/* Desk surface */}
        <rect x="10" y="145" width="140" height="8" rx="2" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1" />
        {/* Desk legs */}
        <rect x="20" y="153" width="6" height="24" rx="1" fill="var(--border-default)" />
        <rect x="134" y="153" width="6" height="24" rx="1" fill="var(--border-default)" />
        {/* Desk front panel */}
        <rect x="18" y="155" width="124" height="18" rx="2" fill="var(--bg-secondary)" stroke="var(--border-subtle)" strokeWidth="0.5" />

        {/* ===== MONITOR ===== */}
        {/* Monitor stand */}
        <rect x="72" y="120" width="16" height="26" rx="2" fill="#555" />
        <rect x="64" y="143" width="32" height="4" rx="2" fill="#666" />

        {/* Monitor bezel */}
        <rect x="35" y="70" width="90" height="54" rx="4" fill="#1a1a2a" stroke="#333" strokeWidth="1.5" />
        {/* Monitor screen */}
        <rect x="40" y="74" width="80" height="44" rx="2" fill={
          s === 'active' ? '#0d1117' :
          s === 'error' ? '#1a0505' :
          s === 'idle' ? '#060608' : '#0d1117'
        } />

        {/* Screen content based on status */}
        <ScreenContent status={s} />

        {/* Monitor power LED */}
        <circle cx="80" cy="122" r="1.5" fill={
          s === 'active' ? '#22c55e' :
          s === 'error' ? '#ef4444' :
          s === 'idle' ? '#333' : '#f59e0b'
        } />

        {/* ===== CHARACTER ===== */}
        <AgentCharacter status={s} palette={palette} />

        {/* ===== NAME TAG ===== */}
        {/* Name plate on desk */}
        <rect x="20" y="158" width="50" height="12" rx="2" fill="var(--bg-card)" stroke="var(--border-subtle)" strokeWidth="0.5" />
      </svg>

      {/* Name + status below the SVG scene */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        textAlign: 'center',
      }}>
        <div style={{
          fontSize: 11,
          fontWeight: 700,
          color: 'var(--text-primary)',
          lineHeight: 1,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          padding: '0 4px',
        }}>
          {agent.agentName}
        </div>
        <div style={{
          fontSize: 9,
          fontWeight: 600,
          color: getStatusColor(s),
          marginTop: 2,
        }}>
          {getStatusLabel(s)}
        </div>
      </div>

      {/* Hover highlight border */}
      {isHovered && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{
            position: 'absolute',
            inset: -4,
            borderRadius: 'var(--border-radius)',
            border: `2px solid ${getStatusColor(s)}`,
            boxShadow: `0 0 16px ${getStatusColor(s)}33`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Alert badge for waiting_approval */}
      {s === 'waiting_approval' && (
        <motion.div
          animate={{ y: [0, -4, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          style={{
            position: 'absolute', top: 8, right: 8,
            width: 20, height: 20, borderRadius: '50%',
            background: 'var(--status-warning)',
            color: '#fff', fontSize: 12, fontWeight: 900,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(245,158,11,0.5)',
          }}
        >!</motion.div>
      )}
    </motion.div>
  );
}

// ============================================================================
// AgentCharacter — The sitting figure at the desk
// ============================================================================

function AgentCharacter({ status, palette }: { status: AgentStatus; palette: typeof palettes[0] }) {
  const isActive = status === 'active';
  const isIdle = status === 'idle' || status === 'completed';
  const isError = status === 'error';
  const isWaiting = status === 'waiting_approval';

  return (
    <g>
      {/* Body / torso sitting in chair */}
      {/* Chair back */}
      <rect x="58" y="100" width="44" height="46" rx="4" fill="var(--bg-secondary)" stroke="var(--border-subtle)" strokeWidth="0.5" />

      {/* Torso */}
      <rect x="62" y="110" width="36" height="30" rx="4" fill={palette.shirt} />
      {/* Collar detail */}
      <path d="M74 110 L80 116 L86 110" fill="none" stroke={`color-mix(in srgb, ${palette.shirt} 60%, white)`} strokeWidth="1" />

      {/* Head */}
      <motion.g
        animate={
          isActive ? { rotate: [-1, 1, -1] } :
          isIdle ? { y: [0, 2, 0] } :
          isWaiting ? { y: [0, -3, 0] } :
          isError ? { x: [-1, 1, -1, 0] } :
          {}
        }
        transition={{
          duration: isActive ? 2 : isIdle ? 3 : isWaiting ? 1.2 : 0.3,
          repeat: Infinity,
          ease: isError ? 'linear' : 'easeInOut',
        }}
        style={{ transformOrigin: '80px 90px' }}
      >
        {/* Neck */}
        <rect x="76" y="102" width="8" height="8" fill={palette.skin} />
        {/* Head shape */}
        <ellipse cx="80" cy="92" rx="14" ry="15" fill={palette.skin} />
        {/* Hair */}
        <ellipse cx="80" cy="83" rx="15" ry="10" fill={palette.hair} />
        <rect x="65" y="82" width="30" height="8" rx="3" fill={palette.hair} />

        {/* Eyes */}
        {isIdle ? (
          // Closed/sleepy eyes
          <g>
            <line x1="72" y1="92" x2="77" y2="92" stroke="#333" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="83" y1="92" x2="88" y2="92" stroke="#333" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        ) : isError ? (
          // X eyes
          <g>
            <line x1="72" y1="89" x2="77" y2="94" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="77" y1="89" x2="72" y2="94" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="83" y1="89" x2="88" y2="94" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="88" y1="89" x2="83" y2="94" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        ) : (
          // Open eyes looking at monitor
          <g>
            <motion.ellipse
              cx="75" cy="92" rx="3" ry="3.5"
              fill="white" stroke="#333" strokeWidth="0.5"
              animate={isActive ? { scaleY: [1, 0.1, 1] } : {}}
              transition={{ duration: 4, repeat: Infinity, times: [0, 0.49, 0.51] }}
              style={{ transformOrigin: '75px 92px' }}
            />
            <circle cx="76" cy="92" r="1.5" fill="#1a1a2e" />
            <motion.ellipse
              cx="85" cy="92" rx="3" ry="3.5"
              fill="white" stroke="#333" strokeWidth="0.5"
              animate={isActive ? { scaleY: [1, 0.1, 1] } : {}}
              transition={{ duration: 4, repeat: Infinity, times: [0, 0.49, 0.51] }}
              style={{ transformOrigin: '85px 92px' }}
            />
            <circle cx="86" cy="92" r="1.5" fill="#1a1a2e" />
          </g>
        )}

        {/* Mouth */}
        {isError ? (
          <path d="M75 99 Q80 96 85 99" fill="none" stroke="#333" strokeWidth="1" />
        ) : isWaiting ? (
          <ellipse cx="80" cy="99" rx="3" ry="2" fill="#333" />
        ) : isActive ? (
          <path d="M76 98 Q80 101 84 98" fill="none" stroke="#333" strokeWidth="1" />
        ) : (
          <line x1="77" y1="99" x2="83" y2="99" stroke="#333" strokeWidth="1" strokeLinecap="round" />
        )}

        {/* Thought/speech bubble for waiting */}
        {isWaiting && (
          <motion.g
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <ellipse cx="110" cy="78" rx="14" ry="10" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="1" />
            <circle cx="100" cy="90" r="2" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="0.5" />
            <circle cx="104" cy="85" r="3" fill="var(--bg-card)" stroke="var(--border-default)" strokeWidth="0.5" />
            <text x="110" y="81" textAnchor="middle" fontSize="10" fill="var(--status-warning)" fontWeight="700">?!</text>
          </motion.g>
        )}

        {/* Zzz for idle */}
        {isIdle && (
          <g>
            {['z', 'Z', 'z'].map((letter, i) => (
              <motion.text
                key={i}
                x={98 + i * 6}
                y={82 - i * 6}
                fontSize={7 + i * 2}
                fontWeight="700"
                fill="var(--text-muted)"
                fontFamily="var(--font-mono)"
                animate={{ opacity: [0, 0.6, 0], y: [82 - i * 6, 76 - i * 8] }}
                transition={{ duration: 2.5, repeat: Infinity, delay: i * 0.5 }}
              >
                {letter}
              </motion.text>
            ))}
          </g>
        )}
      </motion.g>

      {/* Arms */}
      {isActive ? (
        // Typing arms — reach toward keyboard area
        <g>
          <motion.g
            animate={{ rotate: [-2, 2, -2] }}
            transition={{ duration: 0.3, repeat: Infinity }}
            style={{ transformOrigin: '62px 120px' }}
          >
            <rect x="42" y="130" width="22" height="7" rx="3" fill={palette.shirt} />
            <ellipse cx="42" cy="134" rx="4" ry="3.5" fill={palette.skin} />
          </motion.g>
          <motion.g
            animate={{ rotate: [2, -2, 2] }}
            transition={{ duration: 0.3, repeat: Infinity, delay: 0.12 }}
            style={{ transformOrigin: '98px 120px' }}
          >
            <rect x="96" y="130" width="22" height="7" rx="3" fill={palette.shirt} />
            <ellipse cx="118" cy="134" rx="4" ry="3.5" fill={palette.skin} />
          </motion.g>
        </g>
      ) : isWaiting ? (
        // One hand raised
        <g>
          <rect x="42" y="125" width="22" height="7" rx="3" fill={palette.shirt} />
          <ellipse cx="42" cy="129" rx="4" ry="3.5" fill={palette.skin} />
          <motion.g
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            <rect x="100" y="95" width="7" height="28" rx="3" fill={palette.shirt} />
            <ellipse cx="103" cy="93" rx="5" ry="5" fill={palette.skin} />
            {/* Fingers */}
            <rect x="99" y="86" width="3" height="7" rx="1.5" fill={palette.skin} />
            <rect x="103" y="85" width="3" height="8" rx="1.5" fill={palette.skin} />
          </motion.g>
        </g>
      ) : (
        // Arms resting
        <g>
          <rect x="44" y="128" width="20" height="7" rx="3" fill={palette.shirt} />
          <ellipse cx="44" cy="132" rx="4" ry="3.5" fill={palette.skin} />
          <rect x="96" y="128" width="20" height="7" rx="3" fill={palette.shirt} />
          <ellipse cx="116" cy="132" rx="4" ry="3.5" fill={palette.skin} />
        </g>
      )}

      {/* Keyboard on desk */}
      <rect x="55" y="146" width="50" height="2" rx="1" fill="#555" />
      {/* Mouse */}
      <ellipse cx="115" cy="147" rx="5" ry="2" fill="#555" />

      {/* Coffee mug */}
      <rect x="26" y="138" width="8" height="9" rx="1" fill="#8b6914" />
      <rect x="34" y="140" width="4" height="5" rx="2" fill="none" stroke="#8b6914" strokeWidth="1" />
      {/* Steam from coffee if active */}
      {isActive && (
        <g>
          {[0, 1].map(i => (
            <motion.path
              key={i}
              d={`M${29 + i * 3} 138 Q${31 + i * 3} 133 ${29 + i * 3} 128`}
              fill="none"
              stroke="var(--text-muted)"
              strokeWidth="0.8"
              strokeLinecap="round"
              animate={{ opacity: [0, 0.4, 0], y: [0, -3] }}
              transition={{ duration: 2, repeat: Infinity, delay: i * 0.6 }}
            />
          ))}
        </g>
      )}
    </g>
  );
}

// ============================================================================
// ScreenContent — Animated monitor screen content
// ============================================================================

function ScreenContent({ status }: { status: AgentStatus }) {
  if (status === 'active') {
    // Code scrolling on screen
    return (
      <g>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <motion.g
            key={i}
            animate={{ opacity: [0.3, 0.8, 0.3] }}
            transition={{ duration: 0.8 + i * 0.2, repeat: Infinity, delay: i * 0.15 }}
          >
            <rect
              x={44}
              y={78 + i * 6}
              width={12 + (i % 3) * 14 + (i % 2) * 8}
              height={2.5}
              rx={1}
              fill={i % 3 === 0 ? '#7dd3fc' : i % 3 === 1 ? '#c084fc' : '#86efac'}
              opacity={0.7}
            />
          </motion.g>
        ))}
        {/* Cursor blink */}
        <motion.rect
          x={44 + 30}
          y={108}
          width={6}
          height={3}
          fill="#22c55e"
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 0.8, repeat: Infinity }}
        />
      </g>
    );
  }

  if (status === 'error') {
    // Error screen
    return (
      <g>
        <motion.text
          x="80" y="96"
          textAnchor="middle"
          fontSize="8"
          fill="#ef4444"
          fontFamily="monospace"
          fontWeight="700"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1, repeat: Infinity }}
        >
          ERROR
        </motion.text>
        <rect x="55" y="100" width="50" height="2" rx="1" fill="#ef4444" opacity="0.3" />
        <rect x="60" y="104" width="40" height="2" rx="1" fill="#ef4444" opacity="0.2" />
      </g>
    );
  }

  if (status === 'waiting_approval') {
    // Approval prompt on screen
    return (
      <g>
        <rect x="50" y="80" width="60" height="30" rx="2" fill="#1a1520" stroke="#f59e0b" strokeWidth="0.5" />
        <text x="80" y="92" textAnchor="middle" fontSize="6" fill="#f59e0b" fontFamily="monospace">APPROVE?</text>
        <rect x="55" y="96" width="20" height="8" rx="2" fill="#22c55e" opacity="0.5" />
        <rect x="80" y="96" width="20" height="8" rx="2" fill="#ef4444" opacity="0.5" />
        <text x="65" y="102" textAnchor="middle" fontSize="5" fill="white" fontFamily="monospace">YES</text>
        <text x="90" y="102" textAnchor="middle" fontSize="5" fill="white" fontFamily="monospace">NO</text>
      </g>
    );
  }

  if (status === 'completed') {
    // Completed — checkmark on screen
    return (
      <g>
        <text x="80" y="95" textAnchor="middle" fontSize="18" fill="#22c55e" opacity="0.8">✓</text>
        <text x="80" y="110" textAnchor="middle" fontSize="5" fill="#22c55e" fontFamily="monospace" opacity="0.5">DONE</text>
      </g>
    );
  }

  // Idle — screensaver / blank
  return (
    <g>
      <motion.circle
        cx="80" cy="96" r="3"
        fill="none"
        stroke="var(--text-muted)"
        strokeWidth="0.5"
        animate={{ cx: [65, 95, 65], cy: [85, 105, 85] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        opacity={0.3}
      />
    </g>
  );
}

// ============================================================================
// HoverPanel — Rich floating panel showing agent details
// ============================================================================

function HoverPanel({
  agent,
  onApprove,
  onDeny,
}: {
  agent: AgentStatusPayload;
  onApprove?: (id: string) => void;
  onDeny?: (id: string) => void;
}) {
  const thoughts = getThoughts(agent);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.2 }}
      style={{
        position: 'fixed',
        top: 80,
        right: 24,
        width: 300,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--border-radius)',
        boxShadow: 'var(--shadow-elevated)',
        padding: '16px',
        zIndex: 1000,
        pointerEvents: 'auto',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{
          width: 10, height: 10, borderRadius: '50%',
          background: getStatusColor(agent.status),
          boxShadow: `0 0 6px ${getStatusColor(agent.status)}`,
        }} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{agent.agentName}</div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{agent.model}</div>
        </div>
        <span style={{
          fontSize: 9, fontWeight: 700, padding: '3px 8px', borderRadius: 9999,
          background: `color-mix(in srgb, ${getStatusColor(agent.status)} 15%, transparent)`,
          color: getStatusColor(agent.status),
          textTransform: 'uppercase',
        }}>
          {getStatusLabel(agent.status)}
        </span>
      </div>

      {/* Current task */}
      <div style={{
        padding: '8px 10px', borderRadius: 6,
        background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)',
        marginBottom: 10,
      }}>
        <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 3 }}>
          Current Task
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-primary)', lineHeight: 1.5 }}>
          {agent.currentTask || 'No active task'}
        </div>
      </div>

      {/* Thought process */}
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
          💭 What They're Thinking
        </div>
        {thoughts.map((thought, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08 }}
            style={{
              fontSize: 10, color: 'var(--text-secondary)', padding: '3px 0 3px 10px',
              fontFamily: 'var(--font-mono)', borderLeft: '2px solid var(--accent-primary)',
              marginBottom: 2, lineHeight: 1.4,
            }}
          >
            {thought}
          </motion.div>
        ))}
      </div>

      {/* Progress */}
      {agent.progress !== undefined && agent.progress > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)' }}>PROGRESS</span>
            <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{agent.progress}%</span>
          </div>
          <div style={{ width: '100%', height: 5, borderRadius: 3, background: 'var(--bg-secondary)', overflow: 'hidden' }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${agent.progress}%` }}
              transition={{ duration: 0.5 }}
              style={{ height: '100%', borderRadius: 3, background: `linear-gradient(90deg, ${getStatusColor(agent.status)}, var(--accent-secondary))` }}
            />
          </div>
        </div>
      )}

      {/* Stats */}
      {agent.tokenUsage && (
        <div style={{ display: 'flex', gap: 12, fontSize: 10, marginBottom: 12, padding: '6px 0', borderTop: '1px solid var(--border-subtle)' }}>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: 8, textTransform: 'uppercase', marginBottom: 1 }}>Tokens</div>
            <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{(agent.tokenUsage.totalTokens / 1000).toFixed(1)}k</div>
          </div>
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: 8, textTransform: 'uppercase', marginBottom: 1 }}>Cost</div>
            <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', fontWeight: 600 }}>${agent.tokenUsage.estimatedCostUsd?.toFixed(2) || '0.00'}</div>
          </div>
        </div>
      )}

      {/* Actions */}
      {agent.status === 'waiting_approval' && (
        <div style={{ display: 'flex', gap: 6 }}>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => onApprove?.(agent.agentId)}
            style={{ flex: 1, padding: '8px 0', borderRadius: 6, border: 'none', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', color: '#fff', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-primary)' }}>
            ✓ Approve
          </motion.button>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => onDeny?.(agent.agentId)}
            style={{ flex: 1, padding: '8px 0', borderRadius: 6, border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-primary)' }}>
            ✕ Deny
          </motion.button>
        </div>
      )}
    </motion.div>
  );
}

// ============================================================================
// Helpers
// ============================================================================

function StatusDot({ color, label, count }: { color: string; label: string; count: number }) {
  if (count === 0) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      <motion.div
        animate={{ scale: [1, 1.3, 1], opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{ width: 7, height: 7, borderRadius: '50%', background: color, boxShadow: `0 0 5px ${color}` }}
      />
      <span style={{ fontSize: 11, fontWeight: 700, color, fontFamily: 'var(--font-mono)' }}>{count}</span>
      <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{label}</span>
    </div>
  );
}

function getStatusColor(status: AgentStatus): string {
  const map: Record<AgentStatus, string> = {
    active: 'var(--status-active)',
    idle: 'var(--status-idle)',
    waiting_approval: 'var(--status-warning)',
    error: 'var(--status-error)',
    completed: 'var(--accent-primary)',
  };
  return map[status];
}

function getStatusLabel(status: AgentStatus): string {
  const map: Record<AgentStatus, string> = {
    active: '● Working',
    idle: '○ Idle',
    waiting_approval: '◉ Needs You',
    error: '✕ Error',
    completed: '✓ Done',
  };
  return map[status];
}

function getThoughts(agent: AgentStatusPayload): string[] {
  if (agent.status === 'active') {
    return [
      `Working on: ${agent.currentTask}`,
      `Processed ${agent.tokenUsage?.totalTokens?.toLocaleString() || 0} tokens so far`,
      `${agent.progress || 0}% through this task`,
      `Cost so far: $${agent.tokenUsage?.estimatedCostUsd?.toFixed(2) || '0.00'}`,
    ];
  }
  if (agent.status === 'waiting_approval') {
    return [
      `⏸ Paused — needs your decision`,
      `Task: ${agent.currentTask}`,
      `Please approve or deny to continue`,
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
      `Used ${(agent.tokenUsage?.totalTokens || 0).toLocaleString()} tokens`,
    ];
  }
  return [`Standing by for assignment`];
}
