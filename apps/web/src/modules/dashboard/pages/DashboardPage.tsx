import { canSeePrice, useAuth } from '@/modules/auth';
import { ProjectContext, useSelectedProject } from '@/modules/budget';
import { StatusPill } from '@/modules/requisitions';
import {
  DATA_CARD,
  DATA_CARD_NAME,
  DATA_CARD_ROW,
  DATA_CARD_TOP,
  NUM,
  TABLE,
  TABLE_BODY,
  TABLE_WRAP,
  TD,
  TH,
  TH_NUM,
} from '@/shared/components/data-table/styles';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { SummaryBand, type SummaryFact } from '@/shared/components/ui/SummaryBand';
import {
  MONO,
  PANEL,
  PANEL_BODY,
  PANEL_COUNT,
  PANEL_HEAD,
  PANEL_TITLE,
  SK_LINE,
  SK_WIDTH,
} from '@/shared/components/ui/styles';
import { useHealth } from '@/shared/hooks/useHealth';
import { useNavigation } from '@/shared/lib/navigation';
import { errorMessage } from '@/shared/lib/errors';
import { money, moneyOrDash, num, qtyText, timeText } from '@/shared/utils/format';
import { useDashboardData } from '../hooks/useDashboardData';

export function DashboardPage() {
  const { user } = useAuth();
  const { navigate } = useNavigation();
  const role = user?.role ?? 'engineer';
  const seePrice = canSeePrice(role);
  const {
    project,
    projects,
    isLoading: projectsLoading,
    error: projectsError,
    refetch: refetchProjects,
  } = useSelectedProject();
  const { summary, pending, pendingCount, lowStock, recent, recentCount, loading, error, refetch } =
    useDashboardData(role, project);
  // Sample content is marked in the DOM only while the API reports that this is demo data.
  const demo = useHealth().health?.demo === true;

  const openReq = (id: string) => {
    navigate(`/requisitions?req=${encodeURIComponent(id)}`);
  };

  const facts: SummaryFact[] = [
    { label: 'ความคืบหน้า', value: `${summary.progress}%` },
    ...(seePrice
      ? [
          { label: 'งบรวม BOQ', value: money(summary.budgetSatang) },
          { label: 'ใช้จริง', value: money(summary.actualSatang) },
        ]
      : []),
  ];

  const noProjects = !projectsLoading && !projectsError && projects.length === 0;

  return (
    <>
      <PageHeader
        title="ภาพรวมโครงการ"
        icon="overview"
        sub="สรุปงบประมาณ ความคืบหน้า และรายการที่ต้องดำเนินการของโครงการ"
        context={<ProjectContext />}
      />

      {projectsError || error ? (
        <ErrorState
          className="mt-5"
          message={errorMessage(projectsError ?? error, 'โหลดข้อมูลไม่สำเร็จ')}
          onRetry={() => void (projectsError ? refetchProjects() : refetch())}
        />
      ) : noProjects ? (
        <section className={`${PANEL} mt-6`} aria-label="ภาพรวมโครงการ">
          <div className={PANEL_BODY}>
            <EmptyState title="ยังไม่มีโครงการ" text="รอออฟฟิศสร้างโครงการแรก" />
          </div>
        </section>
      ) : (
        <>
          <SummaryBand
            ariaLabel="สรุปโครงการ"
            sample={demo ? 'seed project' : undefined}
            label="งบประมาณคงเหลือ"
            value={money(summary.remainingSatang)}
            meter={
              seePrice
                ? {
                    percent: summary.percent,
                    over: summary.remainingSatang < 0,
                    caption: 'ใช้งบแล้ว',
                    label: `ใช้งบ ${summary.percent}%`,
                  }
                : undefined
            }
            facts={facts}
          />

          <div className="mt-6 grid grid-cols-2 gap-5 max-lg:grid-cols-1">
            <section className={PANEL} aria-label="รายการรอดำเนินการ">
              <div className={PANEL_HEAD}>
                <h2 className={PANEL_TITLE}>รอดำเนินการ</h2>
                <span className={PANEL_COUNT}>{num(pendingCount)}</span>
              </div>
              <div className={PANEL_BODY}>
                {loading ? (
                  <>
                    <span className={`${SK_LINE} ${SK_WIDTH.w60}`} />
                    <span className={`${SK_LINE} ${SK_WIDTH.w90}`} />
                    <span className={`${SK_LINE} ${SK_WIDTH.w40}`} />
                  </>
                ) : pending.length === 0 ? (
                  <EmptyState title="ไม่มีรายการค้าง" />
                ) : (
                  pending.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      className="ui-dim ui-focus group flex w-full cursor-pointer items-center gap-3 border-0 border-b border-row-line bg-transparent py-3 text-left font-sans text-ink transition-colors duration-[var(--motion-hover)] ease-color last:border-b-0 hover:bg-raised"
                      onClick={() => openReq(r.id)}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block overflow-hidden text-ellipsis whitespace-nowrap text-small font-semibold transition-[color] duration-[var(--motion-hover)] ease-color group-hover:text-action">
                          {r.itemName}
                        </span>
                        <span className="mt-px block text-caption text-sub">
                          {r.taskName} · {qtyText(r.qty, r.unit)}
                          {seePrice ? ` · ${moneyOrDash(r.totalCostSatang)}` : ''}
                        </span>
                      </span>
                      <StatusPill status={r.status} />
                    </button>
                  ))
                )}
              </div>
            </section>

            <section className={PANEL} aria-label="วัสดุสต็อกต่ำ">
              <div className={PANEL_HEAD}>
                <h2 className={PANEL_TITLE}>สต็อกต่ำ</h2>
                <span className={PANEL_COUNT}>{num(lowStock.length)}</span>
              </div>
              <div className={PANEL_BODY}>
                {loading ? (
                  <>
                    <span className={`${SK_LINE} ${SK_WIDTH.w60}`} />
                    <span className={`${SK_LINE} ${SK_WIDTH.w90}`} />
                  </>
                ) : lowStock.length === 0 ? (
                  <EmptyState title="สต็อกทุกรายการอยู่ในระดับปกติ" />
                ) : (
                  lowStock.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 border-b border-row-line py-3 last:border-b-0"
                    >
                      <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-small font-semibold">
                        {item.name}
                      </span>
                      <span className="whitespace-nowrap font-mono text-small font-medium text-danger tabular-nums">
                        {num(item.stock)} {item.unit}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <section className={`${PANEL} mt-6`} aria-label="ใบเบิกล่าสุด">
            <div className={PANEL_HEAD}>
              <h2 className={PANEL_TITLE}>ใบเบิกล่าสุด</h2>
              <span className={PANEL_COUNT}>{num(recentCount)}</span>
            </div>
            {loading ? (
              <div className={PANEL_BODY}>
                <span className={`${SK_LINE} ${SK_WIDTH.w70}`} />
                <span className={`${SK_LINE} ${SK_WIDTH.w40}`} />
              </div>
            ) : recent.length === 0 ? (
              <div className={PANEL_BODY}>
                <EmptyState title="ยังไม่มีใบเบิก" />
              </div>
            ) : (
              <>
                <div className={`${TABLE_WRAP} hidden md:block`}>
                  <table className={TABLE}>
                    <thead>
                      <tr>
                        <th className={TH}>วัสดุ</th>
                        <th className={TH}>หมวดงาน</th>
                        <th className={TH_NUM}>จำนวน</th>
                        <th className={TH}>สถานะ</th>
                        {seePrice && <th className={TH_NUM}>มูลค่า</th>}
                        <th className={TH_NUM}>ยื่นเมื่อ</th>
                      </tr>
                    </thead>
                    <tbody className={TABLE_BODY}>
                      {recent.map((r) => (
                        <tr key={r.id}>
                          <td className={TD}>{r.itemName}</td>
                          <td className={TD}>{r.taskName}</td>
                          <td className={`${TD} ${NUM} ${MONO}`}>{qtyText(r.qty, r.unit)}</td>
                          <td className={TD}>
                            <StatusPill status={r.status} />
                          </td>
                          {seePrice && (
                            <td className={`${TD} ${NUM} ${MONO}`}>{moneyOrDash(r.totalCostSatang)}</td>
                          )}
                          <td className={`${TD} ${NUM}`}>{timeText(r.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="md:hidden">
                  {recent.map((r) => (
                    <div key={r.id} className={DATA_CARD}>
                      <div className={DATA_CARD_TOP}>
                        <span className={DATA_CARD_NAME}>{r.itemName}</span>
                        <StatusPill status={r.status} />
                      </div>
                      <div className={DATA_CARD_ROW}>
                        <span>{r.taskName}</span>
                        <span className={`${MONO} text-ink`}>{qtyText(r.qty, r.unit)}</span>
                      </div>
                      <div className={DATA_CARD_ROW}>
                        <span>{timeText(r.createdAt)}</span>
                        {seePrice && (
                          <span className={`${MONO} text-ink`}>{moneyOrDash(r.totalCostSatang)}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </>
      )}
    </>
  );
}
