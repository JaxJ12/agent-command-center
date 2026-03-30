import React, { useState, useEffect, useRef, useCallback, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ThemeContext } from '../../context/ThemeContext';
import { AgentStatusPayload } from '../../../../src/types/swarm';

// ── Constants ──
const FLOOR_W = 920;
const FLOOR_H = 500;
const TILE_SIZE = 20;
const CHAR_W = 22;
const CHAR_H = 32;
const MOVE_SPEED = 0.8;
const TICK_MS = 36;

// ── Zone definitions (3-Room Layout) ──
const WORK_ZONE = { x: 20, y: 30, w: 480, h: 440 };
const initialDeskPositions = [
  { x: 120, y: 150 }, { x: 380, y: 150 }, 
  { x: 120, y: 350 }, { x: 380, y: 350 },
];

const BREAK_ROOM = { x: 520, y: 0, w: 380, h: 220 };
const breakRoomSpots = [
  { x: 650, y: 110 }, { x: 750, y: 110 }, { x: 700, y: 160 }, 
  { x: 820, y: 70 }, 
];

const MEETING = { x: 520, y: 220, w: 380, h: 280 };
const meetingChairs = [
  { x: 640, y: 350 }, { x: 780, y: 350 },
];

const V_WALL = 520;
const H_WALL = 220;

// ── Types & Palettes ──
interface CharacterState {
  x: number; y: number;
  targetX: number; targetY: number;
  facing: 'up' | 'down' | 'left' | 'right';
  walkFrame: number;
  behavior: 'sitting' | 'walking' | 'standing' | 'lounging' | 'waving' | 'pacing' | 'coffee';
  behaviorTimer: number;
  deskIndex: number;
}

const agentPalettes = [
  { hair: '#4a3728', skin: '#f3d9b1', shirt: '#3b82f6', pants: '#1e3a8a', shoe: '#111' },
  { hair: '#2d1a12', skin: '#eec9a3', shirt: '#ef4444', pants: '#7f1d1d', shoe: '#000' },
  { hair: '#f59e0b', skin: '#ffdbac', shirt: '#10b981', pants: '#064e3b', shoe: '#222' },
  { hair: '#111', skin: '#8d5524', shirt: '#8b5cf6', pants: '#4c1d95', shoe: '#000' },
];

// ═══════════════════════════════════════════════════════════════════════════════
// Main Component
// ═══════════════════════════════════════════════════════════════════════════════

export function CommandCenterFloor({ agents, onApprove, onDeny, onToggleRoster }: {
  agents: AgentStatusPayload[];
  onApprove: (id: string, action: string) => void;
  onDeny: (id: string, action: string) => void;
  onToggleRoster: () => void;
}) {
  const { theme } = useContext(ThemeContext);
  const [characters, setCharacters] = useState<CharacterState[]>([]);
  const [hoveredAgent, setHoveredAgent] = useState<number | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  
  // Custom desk state for dynamic provisioning
  const [deskPositions, setDeskPositions] = useState(initialDeskPositions);

  const floorRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);
  const hoverTimeoutRef = useRef<any>(null);

  const isMinimal = theme === 'minimalistic';

  // Initialize characters
  useEffect(() => {
    // If agent count increased, spawn them at desks
    if (agents.length > characters.length) {
      const newChars = agents.slice(characters.length).map((_, idx) => {
        const charIdx = characters.length + idx;
        const desk = deskPositions[charIdx % deskPositions.length];
        return {
          x: desk.x, y: desk.y + 12,
          targetX: desk.x, targetY: desk.y + 12,
          facing: 'down' as const, walkFrame: 0,
          behavior: 'sitting' as const, behaviorTimer: Math.floor(Math.random() * 100),
          deskIndex: charIdx % deskPositions.length,
        };
      });
      setCharacters([...characters, ...newChars]);
    } else if (agents.length < characters.length) {
      setCharacters(characters.slice(0, agents.length));
    }
  }, [agents.length, deskPositions]);

  // Movement Logic
  useEffect(() => {
    if (characters.length === 0) return;
    const interval = setInterval(() => {
      frameRef.current += 1;
      setCharacters(prev => prev.map((char, i) => {
        const agent = agents[i];
        if (!agent) return char;
        let n = { ...char };
        n.behaviorTimer += 1;

        const dx = n.targetX - n.x;
        const dy = n.targetY - n.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 2) {
          n.x += (dx / dist) * MOVE_SPEED;
          n.y += (dy / dist) * MOVE_SPEED;
          n.walkFrame = Math.floor(frameRef.current / 8) % 4;
          n.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
          n.behavior = 'walking';
        } else {
          n.walkFrame = 0;
          const desk = deskPositions[n.deskIndex];
          if (!desk) return char;

          switch (agent.status) {
            case 'active':
              if (agent.collaboratingWith?.length && n.behaviorTimer > 200 && Math.random() < 0.01) {
                const chair = meetingChairs[i % meetingChairs.length];
                n.targetX = chair.x; n.targetY = chair.y;
                n.behavior = 'walking'; n.behaviorTimer = 0;
              } else if (dist <= 2) {
                n.targetX = desk.x; n.targetY = desk.y + 12;
                n.behavior = 'sitting'; n.facing = 'up';
              }
              break;
            case 'idle':
            case 'completed':
              if (n.behaviorTimer % 180 === 0) {
                const spot = breakRoomSpots[Math.floor(Math.random() * breakRoomSpots.length)];
                n.targetX = spot.x + (Math.random() - 0.5) * 30;
                n.targetY = spot.y + (Math.random() - 0.5) * 30;
                n.behavior = 'walking';
              } else if (dist <= 2) {
                n.behavior = 'lounging';
              }
              break;
            case 'waiting_approval':
              n.targetX = desk.x; n.targetY = desk.y + 18;
              if (dist <= 2) { n.behavior = 'waving'; n.facing = 'down'; }
              break;
            case 'error':
              if (n.behaviorTimer % 200 > 150) {
                n.targetX = desk.x + (Math.random() > 0.5 ? 20 : -20);
                n.targetY = desk.y + 30;
                n.behavior = 'standing';
              } else {
                n.targetX = desk.x; n.targetY = desk.y + 12;
                n.behavior = 'sitting';
              }
              break;
          }
        }
        return n;
      }));
    }, TICK_MS);
    return () => clearInterval(interval);
  }, [characters.length, agents, deskPositions]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!floorRef.current) return;
    const rect = floorRef.current.getBoundingClientRect();
    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleHover = (i: number) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setHoveredAgent(i);
  };
  const handleLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => setHoveredAgent(null), 300);
  };

  const provisionDesk = () => {
    const last = deskPositions[deskPositions.length - 1];
    const newDesk = { x: last.x, y: last.y + 100 };
    if (newDesk.y > FLOOR_H - 100) {
       newDesk.x += 100;
       newDesk.y = 150;
    }
    setDeskPositions([...deskPositions, newDesk]);
  };

  const hoveredData = hoveredAgent !== null ? agents[hoveredAgent] : null;

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      {/* Header bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '10px 24px', background: 'var(--bg-card)', borderBottom: '1px solid var(--border-default)' }}>
        <StatusPulse color="#3b82f6" label="Active" count={agents.filter(a => a.status === 'active').length} />
        <StatusPulse color="#f59e0b" label="Pending" count={agents.filter(a => a.status === 'waiting_approval').length} />
        <StatusPulse color="#ef4444" label="Errors" count={agents.filter(a => a.status === 'error').length} />
        <div style={{ flex: 1 }} />
        
        <button onClick={provisionDesk} style={{ padding: '6px 14px', background: 'var(--bg-secondary)', color: 'var(--text-default)', border: '1px solid var(--border-default)', borderRadius: 6, fontWeight: 700, cursor: 'pointer', fontSize: 12, marginRight: 8 }}>
          + Add Desk
        </button>

        <button onClick={onToggleRoster} style={{ padding: '6px 14px', background: 'var(--accent-primary)', color: 'white', border: 'none', borderRadius: 6, fontWeight: 700, cursor: 'pointer', fontSize: 12 }}>
          Manage Swarm
        </button>
      </div>

      <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
        <div ref={floorRef} onMouseMove={handleMouseMove} style={{ 
          width: FLOOR_W, height: FLOOR_H, position: 'relative', borderRadius: 12, overflow: 'hidden',
          boxShadow: isMinimal ? 'none' : 'var(--shadow-elevated)', border: '1px solid var(--border-default)' 
        }}>
          <OfficeFloor />
          <OfficeFurniture deskPositions={deskPositions} />

          {characters.map((char, i) => {
            const agent = agents[i];
            if (!agent) return null;
            return isMinimal ? (
              <MinimalNode key={agent.agentId} char={char} agent={agent} isHovered={hoveredAgent === i} onHover={() => handleHover(i)} onLeave={handleLeave} />
            ) : (
              <PixelCharacter key={agent.agentId} char={char} agent={agent} palette={agentPalettes[i % agentPalettes.length]} isHovered={hoveredAgent === i} onHover={() => handleHover(i)} onLeave={handleLeave} />
            );
          })}

          <AnimatePresence>
            {hoveredData && hoveredAgent !== null && (
              <AgentTooltip agent={hoveredData} x={Math.min(mousePos.x + 10, FLOOR_W - 250)} y={Math.min(mousePos.y - 10, FLOOR_H - 260)} onApprove={onApprove} onDeny={onDeny} onMouseEnter={() => { if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current); }} onMouseLeave={handleLeave} />
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Sub-Components - Themed Visuals
// ═══════════════════════════════════════════════════════════════════════════════

function OfficeFloor() {
  const { theme } = useContext(ThemeContext);
  const isMinimal = theme === 'minimalistic';
  const isGlass = theme === 'glassmorphism';
  const isSkeuo = theme === 'skeumorphism';
  const isRetro = theme === 'retro';
  const isCyber = theme === 'cyberpunk';

  const bgColor = isGlass || isCyber ? '#050510' : isSkeuo ? '#a0522d' : isRetro ? '#3d2b1f' : '#f8fafc';

  return (
    <svg width={FLOOR_W} height={FLOOR_H} style={{ position: 'absolute', top: 0, left: 0 }}>
      <rect width={FLOOR_W} height={FLOOR_H} fill={bgColor} />
      
      {/* ── STANDARD 3: Skeuomorphic (Wood) ── */}
      {isSkeuo && (
        <defs>
          <pattern id="wood-skeuo" width="100" height="20" patternUnits="userSpaceOnUse">
            <rect width="100" height="20" fill="#8b4513" />
            <line x1="0" y1="19" x2="100" y2="19" stroke="#5d2e0d" strokeWidth="0.5" />
            <rect width="100" height="1" fill="rgba(255,255,255,0.05)" />
          </pattern>
        </defs>
      )}
      {isSkeuo && <rect width={FLOOR_W} height={FLOOR_H} fill="url(#wood-skeuo)" />}

      {/* ── STANDARD 4: Retro Pixel (Low-res Wood) ── */}
      {isRetro && (
        <defs>
          <pattern id="wood-retro" width="40" height="40" patternUnits="userSpaceOnUse">
             <rect width="40" height="40" fill="#4a3728" />
             <rect x="0" y="0" width="38" height="38" fill="#5a4636" />
             <rect x="2" y="2" width="34" height="34" fill="#4a3728" />
          </pattern>
        </defs>
      )}
      {isRetro && <rect width={FLOOR_W} height={FLOOR_H} fill="url(#wood-retro)" />}

      {/* ── STANDARD 2: Holographic (Grid) ── */}
      {(isGlass || isCyber) && (
        <g opacity={isCyber ? 0.2 : 0.15}>
          {Array.from({ length: 40 }).map((_, i) => (
             <React.Fragment key={i}>
                <line x1={i * 24} y1="0" x2={i * 24} y2={FLOOR_H} stroke="#00f2ff" strokeWidth="0.5" />
                <line x1="0" y1={i * 24} x2={FLOOR_W} y2={i * 24} stroke="#00f2ff" strokeWidth="0.5" />
             </React.Fragment>
          ))}
        </g>
      )}

      {/* ── Room Areas ── */}
      {/* Breakroom */}
      <rect x={BREAK_ROOM.x} y={BREAK_ROOM.y} width={BREAK_ROOM.w} height={BREAK_ROOM.h} 
        fill={isMinimal ? '#f1f5f9' : isGlass ? 'rgba(0,242,255,0.05)' : isCyber ? 'rgba(255,0,255,0.05)' : 'rgba(0,0,0,0.05)'} 
        stroke={isGlass ? '#00f2ff' : isCyber ? '#ff00ff' : 'none'} strokeDasharray={isCyber ? "4 2" : "0"} />
      
      {/* Meeting Room */}
      <rect x={MEETING.x} y={MEETING.y} width={MEETING.w} height={MEETING.h} 
        fill={isMinimal ? '#e2e8f0' : isGlass ? 'rgba(0,242,255,0.08)' : isCyber ? 'rgba(0,242,255,0.08)' : 'rgba(0,0,0,0.1)'} 
        stroke={isGlass ? '#00f2ff' : isCyber ? '#00f2ff' : 'none'} strokeDasharray={isCyber ? "4 2" : "0"} />

      {/* Walls */}
      <rect x={V_WALL - 1} y={0} width="2" height={FLOOR_H} fill={isCyber ? '#00f2ff' : '#cbd5e1'} opacity={isCyber ? 0.6 : 0.4} />
      <rect x={V_WALL} y={H_WALL - 1} width={FLOOR_W - V_WALL} height="2" fill={isCyber ? '#ff00ff' : '#cbd5e1'} opacity={isCyber ? 0.6 : 0.4} />

      {/* ── CYBERPUNK DECOR: WIRES ── */}
      {isCyber && (
        <g opacity="0.6">
           <path d="M 520 40 L 580 40 L 580 120" stroke="#ff00ff" strokeWidth="1" fill="none" />
           <path d="M 520 180 L 700 180" stroke="#00f2ff" strokeWidth="1" fill="none" />
           <circle cx="580" cy="120" r="2" fill="#ff00ff" />
        </g>
      )}
    </svg>
  );
}

function OfficeFurniture({ deskPositions }: { deskPositions: any[] }) {
  const { theme } = useContext(ThemeContext);
  const isMinimal = theme === 'minimalistic';
  const isGlass = theme === 'glassmorphism';
  const isSkeuo = theme === 'skeumorphism';
  const isRetro = theme === 'retro';
  const isCyber = theme === 'cyberpunk';

  return (
    <>
      {deskPositions.map((pos, i) => (
        <div key={i} style={{ position: 'absolute', left: pos.x - 30, top: pos.y - 15, pointerEvents: 'none', zIndex: 10 }}>
           <svg width="60" height="40">
              {/* Desk Surface */}
              <rect width="60" height="30" rx={isMinimal ? 2 : 4} 
                fill={isMinimal ? '#fff' : isCyber ? '#111' : isSkeuo ? '#deb887' : isRetro ? '#8b4513' : '#eee'} 
                stroke={isGlass ? '#00f2ff' : isCyber ? '#ff00ff' : '#999'} strokeWidth={isGlass || isCyber ? 1.5 : 0.5} />
              {/* Monitors */}
              <rect x="15" y="4" width="30" height="18" rx={1} 
                fill={isCyber ? '#000' : isGlass ? 'rgba(0,242,255,0.2)' : '#333'} 
                stroke={isGlass || isCyber ? '#00f2ff' : 'none'} />
              {isCyber && <rect x="20" y="8" width="20" height="1" fill="#00f2ff" opacity="0.5" />}
           </svg>
        </div>
      ))}

      {/* Meeting Table */}
      <div style={{ position: 'absolute', left: 600, top: 310, pointerEvents: 'none', zIndex: 5 }}>
        <svg width="220" height="90">
           <rect x="10" y="10" width="200" height="70" rx={isSkeuo ? 8 : 2} 
             fill={isSkeuo ? '#8b4513' : isMinimal ? '#fff' : isGlass ? 'rgba(0,242,255,0.05)' : '#444'} 
             stroke={isGlass ? '#00f2ff' : '#666'} strokeWidth={isGlass ? 1.5 : 1} />
           {/* Chairs (minimalist/Holo only) */}
           {!isSkeuo && !isRetro && [40, 90, 140].map(x => (
              <rect key={x} x={x} y="0" width="20" height="10" fill="#eee" opacity="0.3" />
           ))}
        </svg>
      </div>

      {/* Breakroom: Fridge & Water Cooler */}
      <div style={{ position: 'absolute', left: 810, top: 40, pointerEvents: 'none' }}>
        <svg width="60" height="100">
           {/* Fridge */}
           <rect width="40" height="80" fill={isSkeuo ? '#eee' : isRetro ? '#999' : isCyber ? '#222' : '#fff'} stroke="#ccc" />
           <rect x="32" y="20" width="4" height="20" fill="#999" />
           {/* Water Cooler */}
           <circle cx="50" cy="70" r="8" fill={isGlass ? '#00f2ff' : '#a8d8ea'} opacity={0.6} />
           <rect x="45" y="75" width="10" height="15" fill="#fff" stroke="#ccc" />
        </svg>
      </div>

      {/* ── STANDARD 3: Plants with shadows ── */}
      {isSkeuo && [
        { x: 30, y: 40 }, { x: 450, y: 440 }, { x: 880, y: 450 }
      ].map((p, idx) => (
        <div key={idx} style={{ position: 'absolute', left: p.x, top: p.y, pointerEvents: 'none' }}>
           <svg width="30" height="40">
              <ellipse cx="15" cy="35" rx="10" ry="4" fill="rgba(0,0,0,0.2)" />
              <rect x="10" y="25" width="10" height="10" fill="#8b4513" />
              <circle cx="15" cy="15" r="10" fill="#2d5a27" />
           </svg>
        </div>
      ))}
    </>
  );
}

function PixelCharacter({ char, agent, palette, isHovered, onHover, onLeave }: any) {
  const { theme } = useContext(ThemeContext);
  const isCyber = theme === 'cyberpunk';
  const isRetro = theme === 'retro';
  const isMoving = char.behavior === 'walking';
  
  // Custom theme colors for pixel char
  const skinColor = isCyber ? '#00f2ff' : palette.skin;
  const shirtColor = isCyber ? '#1a1a2e' : palette.shirt;

  return (
    <div onMouseEnter={onHover} onMouseLeave={onLeave} style={{ 
      position: 'absolute', left: char.x - CHAR_W / 2, top: char.y - CHAR_H, 
      width: CHAR_W, height: CHAR_H + 10, zIndex: Math.floor(char.y) + 100, cursor: 'pointer',
      transition: 'left 40ms linear, top 40ms linear'
    }}>
      <div style={{ position: 'absolute', left: 3, bottom: 2, width: CHAR_W, height: 6, borderRadius: '50%', background: 'rgba(0,0,0,0.12)' }} />
      <svg width={CHAR_W} height={CHAR_H} viewBox="0 0 22 32" style={{ transform: char.facing === 'left' ? 'scaleX(-1)' : 'none', imageRendering: 'pixelated', filter: isHovered ? `drop-shadow(0 0 4px ${palette.shirt})` : 'none' }}>
        <rect x="7" y="4" width="8" height="7" fill={skinColor} />
        <rect x="6" y="11" width="10" height="8" fill={shirtColor} />
        {isCyber && <rect x="8" y="13" width="6" height="1" fill="#00f2ff" />}
        <rect x="7" y="19" width="4" height={isMoving && char.walkFrame % 2 === 0 ? 4 : 6} fill={palette.pants} />
        <rect x="12" y="19" width="4" height={isMoving && char.walkFrame % 2 !== 0 ? 4 : 6} fill={palette.pants} />
      </svg>
      {agent.status === 'waiting_approval' && (
        <motion.div animate={{ y: [-2, 2] }} transition={{ repeat: Infinity, duration: 0.6 }} style={{ position: 'absolute', top: -15, left: '50%', color: '#f59e0b', fontSize: 16, marginLeft: -6 }}>❗</motion.div>
      )}
    </div>
  );
}

function MinimalNode({ char, agent, isHovered, onHover, onLeave }: any) {
  const color = agent.status === 'active' ? '#3b82f6' : agent.status === 'error' ? '#ef4444' : '#94a3b8';
  return (
    <motion.div onMouseEnter={onHover} onMouseLeave={onLeave}
      animate={{ scale: isHovered ? 1.2 : 1 }}
      style={{ position: 'absolute', left: char.x - 8, top: char.y - 8, width: 16, height: 16, borderRadius: '50%', background: color, border: '2px solid white', cursor: 'pointer', zIndex: 1000, boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }} />
  );
}

function StatusPulse({ color, label, count }: any) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ repeat: Infinity, duration: 2 }} style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-default)' }}>{count} {label}</span>
    </div>
  );
}

function AgentTooltip({ agent, x, y, onApprove, onDeny, onMouseEnter, onMouseLeave }: any) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}
      style={{ position: 'absolute', left: x, top: y, width: 250, background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 12, padding: 16, boxShadow: 'var(--shadow-elevated)', zIndex: 2001 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
         <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{agent.avatar || '🤖'}</div>
         <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{agent.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{agent.role}</div>
         </div>
      </div>
      <div style={{ fontSize: 12, background: 'var(--bg-secondary)', padding: 10, borderRadius: 8, marginBottom: 12, lineHeight: 1.4, borderLeft: '3px solid var(--accent-primary)' }}>{agent.thought}</div>
      {agent.status === 'waiting_approval' && (
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => onApprove(agent.agentId, 'task')} style={{ flex: 1, padding: '8px', background: '#10b981', color: 'white', border: 'none', borderRadius: 6, fontWeight: 700, cursor: 'pointer' }}>Approve</button>
          <button onClick={() => onDeny(agent.agentId, 'task')} style={{ flex: 1, padding: '8px', background: 'var(--bg-secondary)', color: 'var(--text-default)', border: '1px solid var(--border-default)', borderRadius: 6, fontWeight: 700, cursor: 'pointer' }}>Deny</button>
        </div>
      )}
    </motion.div>
  );
}
