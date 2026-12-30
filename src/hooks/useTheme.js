/* ==========================================================================
   useTheme — Light / Dark / Auto theme persistence
   ========================================================================== */
import { useEffect, useState, useCallback } from 'react';

const THEME_KEY = 'hhmt_theme';

export function useTheme() {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return 'auto';
  });

  useEffect(() => {
    if (theme === 'auto') {
      delete document.documentElement.dataset.theme;
      try {
        localStorage.removeItem(THEME_KEY);
      } catch {}
    } else {
      document.documentElement.dataset.theme = theme;
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {}
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      if (prev === 'dark') return 'light';
      if (prev === 'light') return 'dark';
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      return prefersDark ? 'light' : 'dark';
    });
  }, []);

  return { theme, setTheme: setThemeState, toggleTheme };
}
