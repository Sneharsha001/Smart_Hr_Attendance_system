import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';

export type RouteKey =
  | 'dashboard'
  | 'employees'
  | 'attendance'
  | 'analytics'
  | 'settings'
  | 'admin';

interface RouterCtx {
  route: RouteKey;
  params: Record<string, string>;
  navigate: (route: RouteKey, params?: Record<string, string>) => void;
}

const Ctx = createContext<RouterCtx | null>(null);

function parseHash(): { route: RouteKey; params: Record<string, string> } {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const [path, query] = hash.split('?');
  const seg = (path || 'dashboard') as RouteKey;
  const params: Record<string, string> = {};
  if (query) {
    new URLSearchParams(query).forEach((v, k) => (params[k] = v));
  }
  const valid: RouteKey[] = ['dashboard', 'employees', 'attendance', 'analytics', 'settings', 'admin'];
  const route = valid.includes(seg) ? seg : 'dashboard';
  return { route, params };
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(parseHash);

  useEffect(() => {
    const onHash = () => setState(parseHash());
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) window.location.hash = '#/dashboard';
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((route: RouteKey, params?: Record<string, string>) => {
    const q = params ? '?' + new URLSearchParams(params).toString() : '';
    window.location.hash = `#/${route}${q}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return <Ctx.Provider value={{ ...state, navigate }}>{children}</Ctx.Provider>;
}

export function useRouter() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useRouter must be used within RouterProvider');
  return ctx;
}
