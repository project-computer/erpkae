import { useMemo, useState } from 'react';
import { AppShell, type Page } from './components/AppShell';
import { LoginScreen } from './components/LoginScreen';
import { ToastStack } from './components/Toast';
import { useAuth } from './hooks/useAuth';
import { useErp } from './hooks/useErp';
import { useTheme, type ThemeMode } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import { canSeePrice } from './lib/roles';
import { BudgetPage } from './pages/BudgetPage';
import { InventoryPage } from './pages/InventoryPage';
import { OverviewPage } from './pages/OverviewPage';
import { RequisitionsPage } from './pages/RequisitionsPage';
import type { User } from './types';

export default function App() {
  const theme = useTheme();
  const auth = useAuth();

  if (auth.checking) {
    return (
      <main className="auth" aria-busy="true" aria-label="กำลังตรวจสอบเซสชัน">
        <div className="auth-card">
          <span className="skeleton sk-line sk-w60" />
          <span className="skeleton sk-line sk-w90" />
          <span className="skeleton sk-block" />
        </div>
      </main>
    );
  }

  if (!auth.user) {
    return (
      <LoginScreen onLogin={auth.signIn} themeMode={theme.mode} onThemeMode={theme.setMode} />
    );
  }

  return (
    <Console
      user={auth.user}
      onLogout={auth.signOut}
      themeMode={theme.mode}
      onThemeMode={theme.setMode}
    />
  );
}

type ConsoleProps = {
  user: User;
  onLogout: () => void;
  themeMode: ThemeMode;
  onThemeMode: (mode: ThemeMode) => void;
};

function Console({ user, onLogout, themeMode, onThemeMode }: ConsoleProps) {
  const erp = useErp();
  const { toasts, notify } = useToast();
  const [page, setPage] = useState<Page>('overview');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const project = erp.projects[0];
  const seePrice = canSeePrice(user.role);
  const pendingCount = useMemo(
    () =>
      erp.requisitions.filter(
        (r) => r.status === 'pending_admin' || r.status === 'pending_warehouse'
      ).length,
    [erp.requisitions]
  );

  const openReq = (id: string) => {
    setSelectedId(id);
    setPage('requisitions');
  };

  const shared = {
    loading: erp.loading,
    busy: erp.busy,
    run: erp.run,
    notify,
    error: erp.error,
    clearError: () => erp.setError(null),
  };

  return (
    <>
      <AppShell
        page={page}
        onNavigate={setPage}
        user={user}
        onLogout={onLogout}
        themeMode={themeMode}
        onThemeMode={onThemeMode}
        pendingCount={pendingCount}
        error={erp.error}
        onRetry={() => void erp.load()}
      >
        {page === 'overview' && (
          <OverviewPage
            project={project}
            requisitions={erp.requisitions}
            inventory={erp.inventory}
            role={user.role}
            canSeePrice={seePrice}
            loading={erp.loading}
            onOpenReq={openReq}
          />
        )}
        {page === 'requisitions' && (
          <RequisitionsPage
            project={project}
            inventory={erp.inventory}
            requisitions={erp.requisitions}
            role={user.role}
            canSeePrice={seePrice}
            selectedId={selectedId}
            onSelect={setSelectedId}
            {...shared}
          />
        )}
        {page === 'inventory' && (
          <InventoryPage
            inventory={erp.inventory}
            role={user.role}
            canSeePrice={seePrice}
            {...shared}
          />
        )}
        {page === 'budget' && (
          <BudgetPage
            project={project}
            role={user.role}
            canSeePrice={seePrice}
            {...shared}
          />
        )}
      </AppShell>
      <ToastStack toasts={toasts} />
    </>
  );
}
