import { useState, useEffect, ReactNode } from 'react';
import {
  LayoutDashboard,
  Users,
  Clock,
  BarChart3,
  Settings,
  Stethoscope,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Sun,
  Moon,
  Search,
  Bell,
  Activity,
  ChevronRight,
} from 'lucide-react';
import { useRouter, RouteKey } from '@/lib/router';
import { usePrefs } from '@/lib/prefs';
import { IconButton, SearchInput } from './ui';

const NAV: { key: RouteKey; label: string; icon: typeof LayoutDashboard; hint: string }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, hint: 'Executive overview' },
  { key: 'employees', label: 'Employees', icon: Users, hint: 'Directory & onboarding' },
  { key: 'attendance', label: 'Attendance', icon: Clock, hint: 'Records & punches' },
  { key: 'analytics', label: 'Analytics', icon: BarChart3, hint: 'Insights & trends' },
  { key: 'settings', label: 'Settings', icon: Settings, hint: 'Preferences & API' },
  { key: 'admin', label: 'Admin Diagnostics', icon: Stethoscope, hint: 'Explain plans' },
];

const ROUTE_TITLES: Record<RouteKey, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Today at a glance across the organisation' },
  employees: { title: 'Employees', subtitle: 'Directory, departments and onboarding' },
  attendance: { title: 'Attendance', subtitle: 'Records, punches and regularization' },
  analytics: { title: 'Analytics', subtitle: 'Monthly, departmental and trend insights' },
  settings: { title: 'Settings', subtitle: 'Appearance, preferences and API status' },
  admin: { title: 'Admin Diagnostics', subtitle: 'Inspect query plans for analytics endpoints' },
};

function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className="grid place-items-center w-9 h-9 rounded-xl shrink-0"
        style={{ background: 'var(--gradient-brand)', boxShadow: '0 6px 18px rgba(79,70,229,0.4)' }}
      >
        <Activity size={18} color="#fff" strokeWidth={2.6} />
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <p className="font-extrabold text-base leading-none tracking-tight">PulseHR</p>
          <p className="text-[10px] text-faint mt-0.5 leading-none uppercase tracking-wider">Smart Attendance</p>
        </div>
      )}
    </div>
  );
}

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  const { route, navigate } = useRouter();
  return (
    <nav className="flex flex-col gap-1 px-2.5" aria-label="Primary">
      {NAV.map((item) => {
        const Icon = item.icon;
        const active = route === item.key;
        return (
          <button
            key={item.key}
            className={`nav-link ${active ? 'active' : ''}`}
            onClick={() => {
              navigate(item.key);
              onNavigate?.();
            }}
            aria-current={active ? 'page' : undefined}
            title={item.hint}
          >
            <Icon size={18} className="shrink-0" />
            <span className="truncate">{item.label}</span>
            {active && <ChevronRight size={14} className="ml-auto text-faint" />}
          </button>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { route } = useRouter();
  const { theme, toggleTheme } = usePrefs();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setMobileOpen(false);
  }, [route]);

  const meta = ROUTE_TITLES[route];

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--bg)' }}>
      {/* Desktop sidebar */}
      <aside
        className="hidden lg:flex flex-col shrink-0 border-r transition-all duration-300"
        style={{
          width: collapsed ? 76 : 248,
          background: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="flex items-center justify-between p-4 h-16 border-b" style={{ borderColor: 'var(--border)' }}>
          <Logo collapsed={collapsed} />
          <IconButton
            label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((c) => !c)}
            className="hidden xl:inline-flex"
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto py-4 no-scrollbar">
          <p className="px-5 mb-2 text-[10px] font-bold uppercase tracking-wider text-faint">
            {!collapsed && 'Workspace'}
          </p>
          <NavItems />
        </div>
        {!collapsed && (
          <div className="p-3.5 m-3 rounded-xl" style={{ background: 'var(--surface-3)' }}>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: 'var(--accent-500)', animation: 'pulse-ring 2s infinite' }} />
              <p className="text-xs font-semibold">Live mock data</p>
            </div>
            <p className="text-[11px] text-muted leading-snug">
              Illustrative dataset. Connect the FastAPI backend via <span className="font-mono">VITE_API_BASE</span>.
            </p>
          </div>
        )}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 anim-fade" style={{ background: 'var(--scrim)' }} onClick={() => setMobileOpen(false)} />
          <aside
            className="absolute left-0 top-0 bottom-0 w-72 flex flex-col anim-slide-right"
            style={{ background: 'var(--surface)', borderRight: '1px solid var(--border)', animationName: 'slide-in-right' }}
          >
            <div className="flex items-center justify-between p-4 h-16 border-b" style={{ borderColor: 'var(--border)' }}>
              <Logo />
              <IconButton label="Close menu" onClick={() => setMobileOpen(false)}>
                <X size={18} />
              </IconButton>
            </div>
            <div className="flex-1 overflow-y-auto py-4">
              <NavItems onNavigate={() => setMobileOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header
          className="sticky top-0 z-30 h-16 flex items-center gap-3 px-4 sm:px-6 border-b backdrop-blur"
          style={{ background: 'var(--nav-bg)', borderColor: 'var(--nav-border)' }}
        >
          <IconButton label="Open menu" onClick={() => setMobileOpen(true)} className="lg:hidden">
            <Menu size={18} />
          </IconButton>

          <div className="min-w-0 flex-1 flex items-center gap-3">
            <div className="min-w-0 hidden sm:block">
              <h1 className="text-h3 font-bold leading-none truncate">{meta.title}</h1>
              <p className="text-xs text-muted mt-1 truncate">{meta.subtitle}</p>
            </div>
          </div>

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search employees…"
            className="hidden md:block w-56 lg:w-64"
          />

          <IconButton label="Notifications" className="hidden sm:inline-flex">
            <Bell size={17} />
          </IconButton>

          <IconButton label={theme === 'dark' ? 'Switch to light' : 'Switch to dark'} onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </IconButton>

          <div
            className="hidden sm:flex items-center gap-2.5 pl-3 ml-1 border-l h-9"
            style={{ borderColor: 'var(--border)' }}
          >
            <div
              className="grid place-items-center w-8 h-8 rounded-full text-xs font-bold text-white"
              style={{ background: 'var(--gradient-brand)' }}
            >
              HR
            </div>
            <div className="hidden xl:block">
              <p className="text-xs font-semibold leading-none">HR Operator</p>
              <p className="text-[10px] text-faint mt-0.5">Local session</p>
            </div>
          </div>
        </header>

        {/* Page heading (mobile shows title here) */}
        <div className="sm:hidden px-4 pt-4">
          <h1 className="text-h3 font-bold">{meta.title}</h1>
          <p className="text-xs text-muted">{meta.subtitle}</p>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto anim-fade" key={route}>
          {children}
        </main>
      </div>
    </div>
  );
}
