import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type Theme = 'light' | 'dark';
export type Density = 'comfortable' | 'compact';
export type TimeFormat = '12h' | '24h';

interface Prefs {
  theme: Theme;
  density: Density;
  timeFormat: TimeFormat;
}

interface PrefsCtx extends Prefs {
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  setDensity: (d: Density) => void;
  setTimeFormat: (t: TimeFormat) => void;
}

const Ctx = createContext<PrefsCtx | null>(null);

function readStored<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => readStored<Theme>('pulshr.theme', 'dark'));
  const [density, setDensityState] = useState<Density>(() =>
    readStored<Density>('pulshr.density', 'comfortable')
  );
  const [timeFormat, setTimeFormatState] = useState<TimeFormat>(() =>
    readStored<TimeFormat>('pulhrs.time', '24h')
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('pulshr.theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-density', density);
    try {
      localStorage.setItem('pulshr.density', density);
    } catch {
      /* ignore */
    }
  }, [density]);

  useEffect(() => {
    try {
      localStorage.setItem('pulhrs.time', timeFormat);
    } catch {
      /* ignore */
    }
  }, [timeFormat]);

  const setTheme = (t: Theme) => setThemeState(t);
  const toggleTheme = () => setThemeState((p) => (p === 'dark' ? 'light' : 'dark'));

  return (
    <Ctx.Provider
      value={{
        theme,
        density,
        timeFormat,
        setTheme,
        toggleTheme,
        setDensity: setDensityState,
        setTimeFormat: setTimeFormatState,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function usePrefs() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('usePrefs must be used within PrefsProvider');
  return ctx;
}
