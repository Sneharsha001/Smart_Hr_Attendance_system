import { PrefsProvider } from '@/lib/prefs';
import { ToastProvider } from '@/lib/toasts';
import { RouterProvider, useRouter } from '@/lib/router';
import { AppShell } from '@/components/AppShell';
import { ToastHost } from '@/components/ui';
import { DashboardPage } from '@/pages/DashboardPage';
import { EmployeesPage } from '@/pages/EmployeesPage';
import { AttendancePage } from '@/pages/AttendancePage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AdminDiagnosticsPage } from '@/pages/AdminDiagnosticsPage';

function RouteSwitch() {
  const { route } = useRouter();
  switch (route) {
    case 'dashboard':
      return <DashboardPage />;
    case 'employees':
      return <EmployeesPage />;
    case 'attendance':
      return <AttendancePage />;
    case 'analytics':
      return <AnalyticsPage />;
    case 'settings':
      return <SettingsPage />;
    case 'admin':
      return <AdminDiagnosticsPage />;
    default:
      return <DashboardPage />;
  }
}

export default function App() {
  return (
    <PrefsProvider>
      <ToastProvider>
        <RouterProvider>
          <AppShell>
            <RouteSwitch />
          </AppShell>
          <ToastHost />
        </RouterProvider>
      </ToastProvider>
    </PrefsProvider>
  );
}
