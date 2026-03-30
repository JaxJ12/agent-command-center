import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeName } from '../../../../src/types';

// ============================================================================
// ThemeSwitcher — Visual theme picker with live preview swatches
// ============================================================================

const themeInfo: Record<ThemeName, { label: string; icon: string; description: string; colors: string[] }> = {
  minimalistic: {
    label: 'Minimalistic',
    icon: '◻️',
    description: 'Clean, flat corporate',
    colors: ['#f8fafc', '#e2e8f0', '#3b82f6', '#0f172a'],
  },
  glassmorphism: {
    label: 'Glassmorphism',
    icon: '🪟',
    description: 'Frosted glass, dark mesh',
    colors: ['#0f0f23', '#1a1a3e', '#6366f1', '#a78bfa'],
  },
  skeumorphism: {
    label: 'Skeumorphism',
    icon: '🔘',
    description: 'Tactile, embossed, LEDs',
    colors: ['#d4d0c8', '#808080', '#00aa00', '#2c2c2c'],
  },
  retro: {
    label: 'Retro CRT',
    icon: '📺',
    description: 'Green on black, pixelated',
    colors: ['#0a0a0a', '#001100', '#00ff41', '#003300'],
  },
  cyberpunk: {
    label: 'Cyberpunk',
    icon: '⚡',
    description: 'Neon cyan & amber',
    colors: ['#0a0a0f', '#1a1a2e', '#00f0ff', '#ffb800'],
  },
};

export function ThemeSwitcher() {
  const { theme, setTheme, themes } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div style={{ position: 'relative' }}>
      {/* Trigger button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen((prev) => !prev)}
        style={{
          padding: '6px 12px',
          borderRadius: 'var(--border-radius)',
          border: '1px solid var(--border-default)',
          background: 'var(--bg-secondary)',
          color: 'var(--text-secondary)',
          fontSize: '11px',
          fontWeight: 600,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontFamily: 'var(--font-primary)',
        }}
      >
        {themeInfo[theme].icon} {themeInfo[theme].label}
        <motion.span animate={{ rotate: isOpen ? 180 : 0 }} style={{ fontSize: '8px' }}>
          ▼
        </motion.span>
      </motion.button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div
              onClick={() => setIsOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 98,
              }}
            />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '4px',
                width: '260px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--border-radius)',
                boxShadow: 'var(--shadow-elevated)',
                zIndex: 99,
                overflow: 'hidden',
                padding: '6px',
              }}
            >
              {themes.map((t) => {
                const info = themeInfo[t];
                const isActive = theme === t;

                return (
                  <motion.button
                    key={t}
                    whileHover={{ x: 2 }}
                    onClick={() => {
                      setTheme(t);
                      setIsOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      background: isActive
                        ? 'color-mix(in srgb, var(--accent-primary) 10%, transparent)'
                        : 'transparent',
                      fontFamily: 'var(--font-primary)',
                      textAlign: 'left',
                    }}
                  >
                    {/* Color swatches */}
                    <div style={{ display: 'flex', gap: '2px', flexShrink: 0 }}>
                      {info.colors.map((color, i) => (
                        <div
                          key={i}
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: '3px',
                            background: color,
                            border: '1px solid rgba(128, 128, 128, 0.2)',
                          }}
                        />
                      ))}
                    </div>
                    {/* Label */}
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          fontSize: '12px',
                          fontWeight: isActive ? 700 : 500,
                          color: isActive ? 'var(--accent-primary)' : 'var(--text-primary)',
                        }}
                      >
                        {info.icon} {info.label}
                      </div>
                      <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>
                        {info.description}
                      </div>
                    </div>
                    {/* Active check */}
                    {isActive && (
                      <span style={{ color: 'var(--accent-primary)', fontSize: '12px' }}>✓</span>
                    )}
                  </motion.button>
                );
              })}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
