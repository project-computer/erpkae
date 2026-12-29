import { useQuery } from '@tanstack/react-query';
import { HEALTH_URL, requestUrl } from '@/shared/lib/apiClient';

/** What `GET /health` reports about the running deployment. Public: no session is needed. */
export interface HealthInfo {
  ok: true;
  service: string;
  version: string;
  /** Commit the API image was built from; null outside a release pipeline. */
  commit: string | null;
  /** True when the database holds the sample project and the demo accounts. */
  demo: boolean;
}

/** Whether the API answers, and whether this deployment holds demo data. */
export function useHealth() {
  const query = useQuery({
    queryKey: ['health'],
    queryFn: () => requestUrl<HealthInfo>(HEALTH_URL),
    staleTime: 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
  return {
    health: query.data ?? null,
    online: query.isSuccess,
    checking: query.isPending,
    refresh: query.refetch,
  };
}
