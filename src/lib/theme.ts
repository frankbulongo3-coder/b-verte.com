import { useCallback, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'bv-theme';
const EVENT_NAME = 'bv-theme-change';

function storedTheme(): Theme | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
}

function systemTheme(): Theme {
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function getInitialTheme(): Theme {
  return storedTheme() ?? systemTheme();
}

/** Apply a theme to <html>: toggles the `dark` class, color-scheme and the PWA theme-color. */
export function applyTheme(theme: Theme, persist = false): void {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#0a1610' : '#16a34a');
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* ignore */
    }
  }
  try {
    window.dispatchEvent(new CustomEvent<Theme>(EVENT_NAME, { detail: theme }));
  } catch {
    /* ignore */
  }
}

/** Call once at startup (main.tsx) so the saved/system theme is in place before first paint. */
export function initTheme(): Theme {
  const theme = getInitialTheme();
  applyTheme(theme);
  return theme;
}

/**
 * Reactive theme state, synced across every mounted toggle (header, settings, splash…)
 * via a window CustomEvent + the cross-tab `storage` event.
 */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
      ? 'dark'
      : getInitialTheme(),
  );

  useEffect(() => {
    const sync = () =>
      setThemeState(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) sync();
    };
    window.addEventListener(EVENT_NAME, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(EVENT_NAME, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setTheme = useCallback((next: Theme) => {
    applyTheme(next, true);
    setThemeState(next);
  }, []);

  const toggle = useCallback(() => {
    const next: Theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    applyTheme(next, true);
    setThemeState(next);
  }, []);

  return { theme, isDark: theme === 'dark', toggle, setTheme };
}
