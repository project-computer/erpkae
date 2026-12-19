import { useMemo, useState } from 'react';
import { AppShell, type Page } from './components/AppShell';
import { ToastStack } from './components/Toast';
import { useErp } from './hooks/useErp';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import { BudgetPage } from './pages/BudgetPage';
import { InventoryPage } from './pages/InventoryPage';
import { OverviewPage } from './pages/OverviewPage';
import { RequisitionsPage } from './pages/RequisitionsPage';

export default function App() {
  const erp = useErp();
  const theme = useTheme();
  const { toasts, notify } = useToast();
  const [page, setPage] = useState<Page>('overview');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const project = erp.projects[0];
  const canSeePrice = erp.role === 'office' || erp.role === 'admin';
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
        role={erp.role}
        onRoleChange={erp.setRole}
        themeMode={theme.mode}
        onThemeMode={theme.setMode}
        pendingCount={pendingCount}
        error={erp.error}
        onRetry={() => void erp.load()}
      >
        {page === 'overview' && (
          <OverviewPage
            project={project}
            requisitions={erp.requisitions}
            inventory={erp.inventory}
            role={erp.role}
            canSeePrice={canSeePrice}
            loading={erp.loading}
            onOpenReq={openReq}
          />
        )}
        {page === 'requisitions' && (
          <RequisitionsPage
            project={project}
            inventory={erp.inventory}
            requisitions={erp.requisitions}
            role={erp.role}
            canSeePrice={canSeePrice}
            selectedId={selectedId}
            onSelect={setSelectedId}
            {...shared}
          />
        )}
        {page === 'inventory' && (
          <InventoryPage
            inventory={erp.inventory}
            role={erp.role}
            canSeePrice={canSeePrice}
            {...shared}
          />
        )}
        {page === 'budget' && (
          <BudgetPage
            project={project}
            role={erp.role}
            canSeePrice={canSeePrice}
            {...shared}
          />
        )}
      </AppShell>
      <ToastStack toasts={toasts} />
    </>
  );
}
