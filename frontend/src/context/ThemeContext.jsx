import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);
const STORAGE_KEY = 'color-scheme';

function getSystemScheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredOverride() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }) {
  const [override, setOverride] = useState(() => getStoredOverride());

  const applyMeta = useCallback((nextOverride) => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', nextOverride ?? 'light dark');
    }
  }, []);

  useEffect(() => {
    applyMeta(override);
  }, [override, applyMeta]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY) {
        const next = event.newValue === 'light' || event.newValue === 'dark' ? event.newValue : null;
        setOverride(next);
        applyMeta(next);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [applyMeta]);

  // Two-state header toggle per Modern Web Guidance:
  // Always toggle opposite of currently rendered scheme; remove storage if it matches OS preference.
  const toggleTheme = useCallback(() => {
    const system = getSystemScheme();
    const rendered = override ?? system;
    const target = rendered === 'dark' ? 'light' : 'dark';

    try {
      if (target === system) {
        localStorage.removeItem(STORAGE_KEY);
        setOverride(null);
      } else {
        localStorage.setItem(STORAGE_KEY, target);
        setOverride(target);
      }
    } catch {
      setOverride(target === system ? null : target);
    }
  }, [override]);

  return (
    <ThemeContext.Provider value={{ override, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
