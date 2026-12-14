import { useEffect, useState } from 'react';

export type PortalTheme = 'cyber' | 'techwear';

const THEME_STORAGE_KEY = 'portal-hud-theme';

function getInitialTheme(): PortalTheme {
  if (typeof window === 'undefined') return 'cyber';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'cyber' || saved === 'techwear') {
      return saved;
    }
  } catch {
    // Ignore storage access failures in restricted contexts
  }
  return 'cyber';
}

export function useTheme() {
  const [theme, setTheme] = useState<PortalTheme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'cyber' ? 'techwear' : 'cyber'));
  };

  return { theme, setTheme, toggleTheme };
}
