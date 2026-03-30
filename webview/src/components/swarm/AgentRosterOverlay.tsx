import { useState, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ThemeContext } from '../../context/ThemeContext';
import type { AgentStatusPayload } from '../../../../src/types';

// ============================================================================
// AgentRosterOverlay — A slide-out panel to view all agents and add new ones
// ============================================================================

interface Props {
  isOpen: boolean;
  onClose: () => void;
  agents: AgentStatusPayload[];
  setAgents: React.Dispatch<React.SetStateAction<AgentStatusPayload[]>>;
}

export function AgentRosterOverlay({ isOpen, onClose, agents, setAgents }: Props) {
  const { theme, setTheme, themes } = useContext(ThemeContext);
  const [activeTab, setActiveTab] = useState<'roster' | 'logs'>('roster');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Scripter');

  const selectedAgent = agents.find(a => a.agentId === selectedAgentId);

  const handleAddAgent = () => {
    if (!newName.trim()) return;
    
    // Create a new mock agent representing the external connection
    const newAgent: AgentStatusPayload = {
      agentId: `local-${Date.now()}`,
      agentName: newName.trim(),
      status: 'idle',
      currentTask: 'Waiting for webhook connection...',
      model: newRole,
      timestamp: new Date().toISOString(),
      progress: 0,
      tokenUsage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      thoughts: ['Desk provisioned.', 'Awaiting first webhook payload...']
    };
    
    setAgents(prev => [...prev, newAgent]);
    setIsAdding(false);
    setNewName('');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'absolute', inset: 0, zIndex: 1000,
              background: 'rgba(0,0,0,0.5)',
              backdropFilter: 'blur(2px)'
            }}
          />
          
          {/* Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            style={{
              position: 'absolute', top: 0, right: 0, bottom: 0,
              width: 320, zIndex: 1001,
              background: 'var(--bg-elevated)',
              borderLeft: '1px solid var(--border-default)',
              boxShadow: '-10px 0 30px rgba(0,0,0,0.3)',
              display: 'flex', flexDirection: 'column',
              fontFamily: 'var(--font-primary)',
            }}
          >
            {/* Header */}
            <div style={{
              padding: '20px', borderBottom: '1px solid var(--border-subtle)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>Operations Control</h2>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>{agents.length} active agent desks</p>
              </div>
              <button 
                onClick={onClose}
                style={{ 
                  background: 'none', border: 'none', color: 'var(--text-muted)', 
                  cursor: 'pointer', fontSize: 20 
                }}
              >×</button>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-secondary)' }}>
              <button 
                onClick={() => setActiveTab('roster')}
                style={{
                  flex: 1, padding: '12px', border: 'none', background: activeTab === 'roster' ? 'var(--bg-elevated)' : 'transparent',
                  color: activeTab === 'roster' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontSize: 10, fontWeight: 800, cursor: 'pointer', borderBottom: activeTab === 'roster' ? '2px solid var(--accent-primary)' : 'none',
                  letterSpacing: '0.05em'
                }}
              >ROSTER</button>
              <button 
                onClick={() => setActiveTab('logs')}
                style={{
                  flex: 1, padding: '12px', border: 'none', background: activeTab === 'logs' ? 'var(--bg-elevated)' : 'transparent',
                  color: activeTab === 'logs' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  fontSize: 10, fontWeight: 800, cursor: 'pointer', borderBottom: activeTab === 'logs' ? '2px solid var(--accent-primary)' : 'none',
                  letterSpacing: '0.05em'
                }}
              >THOUGHT LOGS</button>
            </div>

            {/* Content Area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
              {activeTab === 'roster' ? (
                <>
                  {agents.map(agent => (
                    <div 
                      key={agent.agentId} 
                      onClick={() => { setSelectedAgentId(agent.agentId); setActiveTab('logs'); }}
                      style={{
                        padding: '12px', marginBottom: '8px',
                        background: 'var(--bg-card)', borderRadius: 8,
                        border: '1px solid var(--border-subtle)',
                        display: 'flex', alignItems: 'center', gap: 12,
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{
                        width: 10, height: 10, borderRadius: '50%',
                        background: getStatusColor(agent.status),
                        boxShadow: `0 0 6px ${getStatusColor(agent.status)}`
                      }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{agent.agentName}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>{agent.model}</div>
                      </div>
                      <div style={{ fontSize: 10, fontWeight: 800, color: getStatusColor(agent.status), textTransform: 'uppercase' }}>
                        {agent.status.replace('_', ' ')}
                      </div>
                    </div>
                  ))}

                  {isAdding && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                      style={{
                        padding: '12px', marginTop: '16px',
                        background: 'rgba(59,130,246,0.05)', borderRadius: 8,
                        border: '1px solid var(--accent-primary)', overflow: 'hidden'
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 800, marginBottom: 8, color: 'var(--accent-primary)' }}>PROVISION NEW DESK</div>
                      <input 
                        type="text" placeholder="Agent Name..." 
                        value={newName} onChange={e => setNewName(e.target.value)}
                        style={{
                          width: '100%', padding: '10px', marginBottom: '10px',
                          background: 'var(--bg-secondary)', border: '1px solid var(--border-default)',
                          color: 'var(--text-primary)', borderRadius: 6, fontSize: 12
                        }}
                      />
                      <select 
                        value={newRole} onChange={e => setNewRole(e.target.value)}
                        style={{
                          width: '100%', padding: '10px', marginBottom: '12px',
                          background: 'var(--bg-secondary)', border: '1px solid var(--border-default)',
                          color: 'var(--text-primary)', borderRadius: 6, fontSize: 12
                        }}
                      >
                        <option value="Scripter">Coder / Scripter</option>
                        <option value="Researcher">Researcher</option>
                        <option value="Reviewer">HITL Reviewer</option>
                        <option value="Scanner">Security Scanner</option>
                      </select>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={handleAddAgent} style={{
                          flex: 1, padding: '10px', background: 'var(--accent-primary)', color: 'white',
                          border: 'none', borderRadius: 6, fontWeight: 700, cursor: 'pointer'
                        }}>Initialize</button>
                        <button onClick={() => setIsAdding(false)} style={{
                          flex: 1, padding: '10px', background: 'transparent', color: 'var(--text-secondary)',
                          border: '1px solid var(--border-default)', borderRadius: 6, fontWeight: 700, cursor: 'pointer'
                        }}>Cancel</button>
                      </div>
                    </motion.div>
                  )}
                </>
              ) : (
                <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  {selectedAgent ? (
                    <>
                      <div style={{ marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid var(--border-subtle)' }}>
                        <button 
                          onClick={() => setSelectedAgentId(null)}
                          style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontSize: 10, cursor: 'pointer', padding: 0, fontWeight: 800 }}
                        >← BACK TO ROSTER</button>
                        <div style={{ fontSize: 16, fontWeight: 800, marginTop: 4 }}>{selectedAgent.agentName}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{selectedAgent.currentTask}</div>
                      </div>
                      <div style={{ flex: 1, overflowY: 'auto' }}>
                        {(selectedAgent.thoughts || []).map((thought, i) => (
                          <div key={i} style={{ 
                            padding: '10px', marginBottom: 8, background: 'var(--bg-secondary)', 
                            borderRadius: 6, fontSize: 11, fontFamily: 'var(--font-mono)', borderLeft: '4px solid var(--accent-primary)',
                            color: 'var(--text-secondary)', lineHeight: 1.4
                          }}>
                            {thought}
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center', marginTop: 60, padding: 20 }}>
                      Select an agent from the Roster pulse to view its internal thought logs.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            {activeTab === 'roster' && !isAdding && (
              <div style={{ padding: '20px', borderTop: '1px solid var(--border-subtle)' }}>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.05em' }}>UI VISUAL THEME</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {themes.map(t => (
                      <button
                        key={t}
                        onClick={() => setTheme(t)}
                        style={{
                          padding: '4px 8px', fontSize: 9, borderRadius: 4,
                          background: theme === t ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                          color: theme === t ? 'white' : 'var(--text-secondary)',
                          border: 'none', cursor: 'pointer', fontWeight: 700,
                          textTransform: 'uppercase'
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={() => setIsAdding(true)}
                  style={{
                    width: '100%', padding: '14px', background: 'var(--bg-secondary)', color: 'var(--text-primary)',
                    border: '2px dashed var(--border-default)', borderRadius: 10, fontWeight: 800,
                    cursor: 'pointer', transition: 'all 0.2s', fontSize: 13
                  }}
                >
                  + PROVISION DESK
                </button>
                <p style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', marginTop: 12, lineHeight: 1.4 }}>
                  Connect your personal agents via the 127.0.0.1:4711/webhook local server.
                </p>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function getStatusColor(s: string): string {
  return { 
    active: 'var(--status-active)', idle: 'var(--status-idle)', 
    waiting_approval: 'var(--status-warning)', error: 'var(--status-error)', completed: 'var(--accent-primary)' 
  }[s] || 'var(--status-idle)';
}
