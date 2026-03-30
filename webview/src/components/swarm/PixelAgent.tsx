import { motion } from 'framer-motion';
import { useTheme } from '../../hooks/useTheme';
import type { AgentStatus } from '../../../../src/types';

// ============================================================================
// AgentAvatar — Theme-aware, unique geometric agent avatars
//
// Each theme transforms HOW agents look:
//   Minimalistic  → Clean bordered circles/shapes with flat fills
//   Glassmorphism → Semi-transparent frosted orbs with glow
//   Skeumorphism  → Embossed metallic badges with inset shadows
//   Retro         → Monochrome terminal glyphs, ASCII-style
//   Cyberpunk     → Hard-edged holographic shapes with neon outlines
// ============================================================================

interface AgentAvatarProps {
  status: AgentStatus;
  agentIndex: number;
  size?: number;
}

// Unique identity per agent: shape variant + color
const agentIdentities = [
  { accentA: '#3b82f6', accentB: '#60a5fa', shape: 'circle', glyph: 'α' },
  { accentA: '#22c55e', accentB: '#4ade80', shape: 'hex', glyph: 'β' },
  { accentA: '#a855f7', accentB: '#c084fc', shape: 'circle', glyph: 'γ' },
  { accentA: '#f59e0b', accentB: '#fbbf24', shape: 'diamond', glyph: 'δ' },
  { accentA: '#ef4444', accentB: '#f87171', shape: 'hex', glyph: 'ε' },
  { accentA: '#06b6d4', accentB: '#22d3ee', shape: 'circle', glyph: 'ζ' },
  { accentA: '#ec4899', accentB: '#f472b6', shape: 'diamond', glyph: 'η' },
  { accentA: '#14b8a6', accentB: '#2dd4bf', shape: 'hex', glyph: 'θ' },
];

export function AgentAvatar({ status, agentIndex, size = 56 }: AgentAvatarProps) {
  const { theme } = useTheme();
  const identity = agentIdentities[agentIndex % agentIdentities.length];

  // Render based on active theme
  switch (theme) {
    case 'retro':
      return <RetroAvatar status={status} identity={identity} size={size} />;
    case 'cyberpunk':
      return <CyberpunkAvatar status={status} identity={identity} size={size} index={agentIndex} />;
    case 'glassmorphism':
      return <GlassAvatar status={status} identity={identity} size={size} index={agentIndex} />;
    case 'skeumorphism':
      return <SkeumorphicAvatar status={status} identity={identity} size={size} index={agentIndex} />;
    default:
      return <MinimalisticAvatar status={status} identity={identity} size={size} index={agentIndex} />;
  }
}

type Identity = typeof agentIdentities[0];

// ============================================================================
// MINIMALISTIC — Clean, bordered shapes with simple eyes
// ============================================================================
function MinimalisticAvatar({ status, identity, size, index }: { status: AgentStatus; identity: Identity; size: number; index: number }) {
  return (
    <div style={{ width: size, height: size, position: 'relative' }}>
      <svg viewBox="0 0 56 56" width={size} height={size}>
        <defs>
          <linearGradient id={`m-${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={identity.accentA} />
            <stop offset="100%" stopColor={identity.accentB} />
          </linearGradient>
        </defs>
        <ShapeOutline shape={identity.shape} fill={`url(#m-${index})`} stroke="none" />
        <VisorInset shape={identity.shape} fill="rgba(0,0,0,0.3)" />
        <UniversalEyes status={status} />
        <WaveformMouth status={status} color="rgba(255,255,255,0.7)" />
      </svg>
      <OverlayBadge status={status} identity={identity} />
    </div>
  );
}

// ============================================================================
// GLASSMORPHISM — Frosted translucent orbs with blur and glow
// ============================================================================
function GlassAvatar({ status, identity, size, index }: { status: AgentStatus; identity: Identity; size: number; index: number }) {
  return (
    <div style={{ width: size, height: size, position: 'relative' }}>
      <svg viewBox="0 0 56 56" width={size} height={size}>
        <defs>
          <radialGradient id={`g-${index}`} cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor={identity.accentA} stopOpacity="0.5" />
            <stop offset="100%" stopColor={identity.accentB} stopOpacity="0.15" />
          </radialGradient>
          <filter id={`g-blur-${index}`}>
            <feGaussianBlur stdDeviation="1" />
          </filter>
        </defs>
        {/* Outer glow */}
        {status === 'active' && (
          <motion.circle cx="28" cy="28" r="27" fill="none" stroke={identity.accentA} strokeWidth="1"
            animate={{ r: [25, 27, 25], opacity: [0.2, 0.5, 0.2] }}
            transition={{ duration: 2.5, repeat: Infinity }} />
        )}
        {/* Frosted body */}
        <ShapeOutline shape={identity.shape} fill={`url(#g-${index})`} stroke={identity.accentA} strokeOpacity={0.3} />
        {/* Glass highlight */}
        <ellipse cx="24" cy="20" rx="10" ry="6" fill="rgba(255,255,255,0.08)" />
        <VisorInset shape={identity.shape} fill="rgba(0,0,0,0.2)" />
        <UniversalEyes status={status} />
        <WaveformMouth status={status} color={identity.accentA} />
      </svg>
      <OverlayBadge status={status} identity={identity} />
    </div>
  );
}

// ============================================================================
// SKEUMORPHISM — Embossed metallic badges with inset/shadow effects
// ============================================================================
function SkeumorphicAvatar({ status, identity, size, index }: { status: AgentStatus; identity: Identity; size: number; index: number }) {
  return (
    <div style={{ width: size, height: size, position: 'relative' }}>
      <svg viewBox="0 0 56 56" width={size} height={size}>
        <defs>
          <linearGradient id={`s-${index}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={identity.accentB} />
            <stop offset="50%" stopColor={identity.accentA} />
            <stop offset="100%" stopColor={`color-mix(in srgb, ${identity.accentA} 60%, black)`} />
          </linearGradient>
        </defs>
        {/* Base shadow */}
        <ShapeOutline shape={identity.shape} fill="#999" scale={1.04} offsetY={2} />
        {/* Main body */}
        <ShapeOutline shape={identity.shape} fill={`url(#s-${index})`} stroke="rgba(255,255,255,0.3)" />
        {/* Top highlight */}
        <ellipse cx="28" cy="18" rx="12" ry="6" fill="rgba(255,255,255,0.15)" />
        <VisorInset shape={identity.shape} fill="rgba(0,0,0,0.35)" />
        {/* LED-style eyes */}
        <LEDEyes status={status} />
        <WaveformMouth status={status} color="rgba(255,255,255,0.6)" />
      </svg>
      <OverlayBadge status={status} identity={identity} />
    </div>
  );
}

// ============================================================================
// RETRO CRT — Monochrome terminal glyphs, all green phosphor
// ============================================================================
function RetroAvatar({ status, identity, size }: { status: AgentStatus; identity: Identity; size: number }) {
  const green = '#00ff41';
  const dimGreen = status === 'idle' ? '#005500' : status === 'error' ? '#ff3333' : green;

  return (
    <div style={{ width: size, height: size, position: 'relative' }}>
      <svg viewBox="0 0 56 56" width={size} height={size} style={{ imageRendering: 'pixelated' }}>
        {/* Terminal frame */}
        <rect x="4" y="4" width="48" height="48" rx="2" fill="#0a0a0a" stroke={dimGreen} strokeWidth="1.5" />
        {/* Scanlines */}
        {[...Array(12)].map((_, i) => (
          <rect key={i} x="4" y={4 + i * 4} width="48" height="1" fill="rgba(0,255,65,0.03)" />
        ))}
        {/* Greek letter glyph */}
        <motion.text
          x="28" y="34"
          textAnchor="middle"
          fontSize="22"
          fontFamily="'IBM Plex Mono', 'Courier New', monospace"
          fontWeight="700"
          fill={dimGreen}
          animate={status === 'active' ? { opacity: [0.7, 1, 0.7] } : {}}
          transition={{ duration: 1, repeat: Infinity }}
          style={{ textShadow: `0 0 6px ${dimGreen}` } as any}
        >
          {identity.glyph}
        </motion.text>
        {/* Cursor blink for active */}
        {status === 'active' && (
          <motion.rect
            x="38" y="28" width="6" height="2" fill={green}
            animate={{ opacity: [1, 0, 1] }}
            transition={{ duration: 0.8, repeat: Infinity }}
          />
        )}
        {/* Error static */}
        {status === 'error' && (
          <motion.g animate={{ opacity: [0, 0.3, 0] }} transition={{ duration: 0.3, repeat: Infinity }}>
            {[...Array(8)].map((_, i) => (
              <rect key={i} x={8 + Math.random() * 36} y={8 + Math.random() * 36} width={2 + Math.random() * 4} height="2" fill="#ff3333" />
            ))}
          </motion.g>
        )}
      </svg>
      <OverlayBadge status={status} identity={identity} />
    </div>
  );
}

// ============================================================================
// CYBERPUNK — Hard-edged holographic shapes with neon outlines
// ============================================================================
function CyberpunkAvatar({ status, identity, size, index }: { status: AgentStatus; identity: Identity; size: number; index: number }) {
  const neonA = '#00f0ff';
  const neonB = '#ffb800';
  const agentNeon = index % 2 === 0 ? neonA : neonB;

  return (
    <div style={{ width: size, height: size, position: 'relative' }}>
      <svg viewBox="0 0 56 56" width={size} height={size}>
        <defs>
          <filter id={`c-glow-${index}`}>
            <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor={agentNeon} floodOpacity="0.6" />
          </filter>
        </defs>
        {/* Hard-edged shape — cut corner polygon */}
        <motion.polygon
          points="8,4 48,4 52,8 52,48 48,52 8,52 4,48 4,8"
          fill="rgba(10,10,20,0.8)"
          stroke={agentNeon}
          strokeWidth="1.5"
          filter={`url(#c-glow-${index})`}
          animate={status === 'active' ? {
            strokeOpacity: [0.6, 1, 0.6],
          } : {}}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
        {/* Inner frame */}
        <polygon
          points="12,8 44,8 48,12 48,44 44,48 12,48 8,44 8,12"
          fill="none"
          stroke={agentNeon}
          strokeWidth="0.5"
          strokeOpacity="0.2"
        />
        {/* Greek glyph */}
        <text
          x="28" y="32"
          textAnchor="middle"
          fontSize="18"
          fontFamily="'Rajdhani', 'Share Tech Mono', monospace"
          fontWeight="700"
          fill={agentNeon}
        >
          {identity.glyph}
        </text>
        {/* Scanning line for active */}
        {status === 'active' && (
          <motion.line
            x1="10" x2="46"
            stroke={agentNeon}
            strokeWidth="1"
            strokeOpacity="0.4"
            animate={{ y1: [10, 46, 10], y2: [10, 46, 10] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          />
        )}
        {/* Glitch for error */}
        {status === 'error' && (
          <motion.g
            animate={{ x: [-2, 2, -1, 0] }}
            transition={{ duration: 0.2, repeat: Infinity }}
          >
            <rect x="12" y="24" width="32" height="2" fill="#ff2255" opacity="0.5" />
            <rect x="16" y="30" width="24" height="1" fill="#ff2255" opacity="0.3" />
          </motion.g>
        )}
      </svg>
      <OverlayBadge status={status} identity={identity} />
    </div>
  );
}

// ============================================================================
// Shared sub-components
// ============================================================================

function ShapeOutline({ shape, fill, stroke = 'none', strokeOpacity = 1, scale = 1, offsetY = 0 }: {
  shape: string; fill: string; stroke?: string; strokeOpacity?: number; scale?: number; offsetY?: number;
}) {
  const cx = 28, cy = 28 + offsetY, r = 22 * scale;
  switch (shape) {
    case 'hex':
      return <polygon points={hexPoints(cx, cy, r)} fill={fill} stroke={stroke} strokeWidth="1" strokeOpacity={strokeOpacity} />;
    case 'diamond':
      return <polygon points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`} fill={fill} stroke={stroke} strokeWidth="1" strokeOpacity={strokeOpacity} />;
    default:
      return <circle cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} strokeWidth="1" strokeOpacity={strokeOpacity} />;
  }
}

function VisorInset({ shape, fill }: { shape: string; fill: string }) {
  const cx = 28, cy = 28, r = 15;
  switch (shape) {
    case 'hex':
      return <polygon points={hexPoints(cx, cy, r)} fill={fill} />;
    case 'diamond':
      return <polygon points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`} fill={fill} />;
    default:
      return <circle cx={cx} cy={cy} r={r} fill={fill} />;
  }
}

function hexPoints(cx: number, cy: number, r: number): string {
  return [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
    })
    .join(' ');
}

function UniversalEyes({ status }: { status: AgentStatus }) {
  const eyeColor = status === 'error' ? '#ff4444' : '#ffffff';
  const opacity = status === 'idle' ? 0.25 : status === 'completed' ? 0.5 : 0.9;

  if (status === 'error') {
    return (
      <motion.g animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 0.8, repeat: Infinity }}>
        <line x1="19" y1="23" x2="25" y2="29" stroke={eyeColor} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="25" y1="23" x2="19" y2="29" stroke={eyeColor} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="31" y1="23" x2="37" y2="29" stroke={eyeColor} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="37" y1="23" x2="31" y2="29" stroke={eyeColor} strokeWidth="1.5" strokeLinecap="round" />
      </motion.g>
    );
  }

  if (status === 'idle' || status === 'completed') {
    return (
      <g opacity={opacity}>
        <line x1="19" y1="26" x2="25" y2="26" stroke={eyeColor} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="31" y1="26" x2="37" y2="26" stroke={eyeColor} strokeWidth="1.5" strokeLinecap="round" />
      </g>
    );
  }

  return (
    <g opacity={opacity}>
      <motion.circle cx="22" cy="26" r="3" fill={eyeColor}
        animate={status === 'active' ? { r: [2.5, 3.5, 2.5] } : {}}
        transition={{ duration: 2.5, repeat: Infinity }}
      />
      <motion.circle cx="34" cy="26" r="3" fill={eyeColor}
        animate={status === 'active' ? { r: [2.5, 3.5, 2.5] } : {}}
        transition={{ duration: 2.5, repeat: Infinity, delay: 0.2 }}
      />
    </g>
  );
}

function LEDEyes({ status }: { status: AgentStatus }) {
  const color = status === 'error' ? '#ff0000' : status === 'active' ? '#00ff00' : status === 'idle' ? '#444' : '#ffaa00';

  return (
    <g>
      <motion.circle cx="22" cy="26" r="3" fill={color}
        animate={status === 'active' ? { opacity: [0.7, 1, 0.7] } : {}}
        transition={{ duration: 1, repeat: Infinity }}
        style={{ filter: status !== 'idle' ? `drop-shadow(0 0 3px ${color})` : undefined } as any}
      />
      <motion.circle cx="34" cy="26" r="3" fill={color}
        animate={status === 'active' ? { opacity: [0.7, 1, 0.7] } : {}}
        transition={{ duration: 1, repeat: Infinity, delay: 0.15 }}
        style={{ filter: status !== 'idle' ? `drop-shadow(0 0 3px ${color})` : undefined } as any}
      />
    </g>
  );
}

function WaveformMouth({ status, color }: { status: AgentStatus; color: string }) {
  if (status === 'active') {
    return (
      <g>
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.rect key={i} x={20 + i * 4} y={34} width="2" rx="1" fill={color}
            animate={{ height: [2, 5 + Math.random() * 3, 2], y: [34, 33 - Math.random(), 34] }}
            transition={{ duration: 0.35 + Math.random() * 0.2, repeat: Infinity, delay: i * 0.06 }}
          />
        ))}
      </g>
    );
  }
  if (status === 'waiting_approval') {
    return (
      <motion.g animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.5, repeat: Infinity }}>
        <circle cx="24" cy="35" r="1.5" fill={color} />
        <circle cx="28" cy="35" r="1.5" fill={color} />
        <circle cx="32" cy="35" r="1.5" fill={color} />
      </motion.g>
    );
  }
  return <line x1="22" y1="35" x2="34" y2="35" stroke={color} strokeWidth="1.5" strokeLinecap="round" opacity={0.3} />;
}

function OverlayBadge({ status, identity }: { status: AgentStatus; identity: Identity }) {
  if (status === 'waiting_approval') {
    return (
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{
          position: 'absolute', top: -3, right: -3, width: 15, height: 15, borderRadius: '50%',
          background: 'var(--status-warning)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 9, fontWeight: 900, color: '#fff', boxShadow: '0 0 6px rgba(245,158,11,0.5)', pointerEvents: 'none',
        }}
      >!</motion.div>
    );
  }
  if (status === 'error') {
    return (
      <motion.div
        animate={{ opacity: [0, 0.6, 0] }}
        transition={{ duration: 1, repeat: Infinity }}
        style={{ position: 'absolute', inset: -3, borderRadius: '50%', border: '2px solid #ef4444', pointerEvents: 'none' }}
      />
    );
  }
  if (status === 'completed') {
    return (
      <div style={{
        position: 'absolute', top: -3, right: -3, width: 15, height: 15, borderRadius: '50%',
        background: 'var(--accent-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 9, color: '#fff', fontWeight: 700, pointerEvents: 'none',
      }}>✓</div>
    );
  }
  if (status === 'active') {
    return (
      <motion.div
        animate={{ boxShadow: [`0 0 0px ${identity.accentA}00`, `0 0 12px ${identity.accentA}44`, `0 0 0px ${identity.accentA}00`] }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{ position: 'absolute', inset: -2, borderRadius: '50%', pointerEvents: 'none' }}
      />
    );
  }
  return null;
}
