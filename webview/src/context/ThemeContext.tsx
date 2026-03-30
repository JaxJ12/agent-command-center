import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import type { ThemeName } from '../../../src/types';

// ============================================================================
// ThemeContext — Manages the active theme across the webview
// ============================================================================

interface ThemeContextValue {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  themes: ThemeName[];
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: 'minimalistic',
  setTheme: () => {},
  themes: [],
});

const ALL_THEMES: ThemeName[] = ['minimalistic', 'glassmorphism', 'skeumorphism', 'retro', 'cyberpunk'];

interface ThemeProviderProps {
  children: ReactNode;
  initialTheme?: ThemeName;
  onThemeChange?: (theme: ThemeName) => void;
}

export function ThemeProvider({ children, initialTheme = 'minimalistic', onThemeChange }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemeName>(initialTheme);

  const setTheme = useCallback(
    (newTheme: ThemeName) => {
      setThemeState(newTheme);
      onThemeChange?.(newTheme);

      // Apply transition class temporarily for smooth switching
      document.documentElement.classList.add('theme-transition');
      setTimeout(() => {
        document.documentElement.classList.remove('theme-transition');
      }, 400);
    },
    [onThemeChange],
  );

  // Apply theme class to root
  useEffect(() => {
    const root = document.documentElement;
    // Remove all theme classes
    ALL_THEMES.forEach((t) => root.classList.remove(`theme-${t}`));
    // Add active theme
    root.classList.add(`theme-${theme}`);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: ALL_THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}
