import {
  ACTIONS_COL,
  DATA_CARD,
  DATA_CARD_NAME,
  DATA_CARD_ROW,
  DATA_CARD_TOP,
  MINI_NUM,
  NUM,
  ROW_ACTIONS,
  TABLE,
  TABLE_BODY,
  TABLE_WRAP,
  TD,
  TH,
  TH_ACTIONS,
  TH_NUM,
} from '@/shared/components/data-table/styles';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { Meter } from '@/shared/components/ui/Meter';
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
import { money } from '@/shared/utils/format';
import { canUpdateProgress } from '../permissions';
import type { Project } from '../types';
import type { Role } from '@/modules/auth';

type Props = {
  project?: Project;
  role: Role;
  canSeePrice: boolean;
  loading: boolean;
  busy: boolean;
  onUpdateProgress: (taskId: string, delta: number) => void;
};

/** Work-category budget table on desktop and record cards on mobile. */
export function BudgetTable({
  project,
  role,
  canSeePrice,
  loading,
  busy,
  onUpdateProgress,
}: Props) {
  const canUpdate = canUpdateProgress(role);

  return (
    <section className={`${PANEL} mt-5`} aria-label="งบประมาณรายหมวดงาน">
      <div className={PANEL_HEAD}>
        <h2 className={PANEL_TITLE}>งบประมาณรายหมวดงาน</h2>
        <span className={PANEL_COUNT}>{project?.tasks.length ?? 0}</span>
      </div>

      {loading ? (
        <div className={PANEL_BODY}>
          <span className={`${SK_LINE} ${SK_WIDTH.w70}`} />
          <span className={`${SK_LINE} ${SK_WIDTH.w40}`} />
        </div>
      ) : !project || project.tasks.length === 0 ? (
        <div className={PANEL_BODY}>
          <EmptyState title="ยังไม่มีหมวดงาน" text="เพิ่มหมวดงานเพื่อเริ่มคุมงบประมาณ" />
        </div>
      ) : (
        <>
          <div className={`${TABLE_WRAP} hidden md:block`}>
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>หมวดงาน</th>
                  <th className={TH}>ความคืบหน้า</th>
                  <th className={TH_NUM}>คงเหลือ</th>
                  {canSeePrice && <th className={TH_NUM}>ใช้ไป / งบ</th>}
                  {canUpdate && <th className={TH_ACTIONS}>อัปเดต</th>}
                </tr>
              </thead>
              <tbody className={TABLE_BODY}>
                {project.tasks.map((task) => {
                  const remaining = task.remainingBudgetSatang;
                  return (
                    <tr key={task.id}>
                      <td className={TD}>{task.name}</td>
                      <td className={TD}>
                        <div className="flex w-40 items-center gap-2">
                          <span className="min-w-0 flex-1">
                            <Meter
                              small
                              percent={task.progress}
                              label={`คืบหน้า ${task.progress}%`}
                            />
                          </span>
                          <span className={`${MONO} text-caption whitespace-nowrap`}>
                            {task.progress}%
                          </span>
                        </div>
                      </td>
                      <td className={`${TD} ${NUM} ${MONO} ${remaining < 0 ? 'text-danger' : ''}`}>
                        {money(remaining)}
                      </td>
                      {canSeePrice && task.actualCostSatang !== null && task.budgetSatang !== null && (
                        <td className={`${TD} ${NUM} ${MONO}`}>
                          {money(task.actualCostSatang)} / {money(task.budgetSatang)}
                        </td>
                      )}
                      {canUpdate && (
                        <td className={`${TD} ${ACTIONS_COL}`}>
                          <div className={ROW_ACTIONS}>
                            <button
                              type="button"
                              className={MINI_NUM}
                              aria-label={`ลดความคืบหน้า ${task.name} 10 เปอร์เซ็นต์`}
                              disabled={busy}
                              onClick={() => onUpdateProgress(task.id, -10)}
                            >
                              −10
                            </button>
                            <button
                              type="button"
                              className={MINI_NUM}
                              aria-label={`เพิ่มความคืบหน้า ${task.name} 10 เปอร์เซ็นต์`}
                              disabled={busy}
                              onClick={() => onUpdateProgress(task.id, 10)}
                            >
                              +10
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden">
            {project.tasks.map((task) => {
              const remaining = task.remainingBudgetSatang;
              return (
                <div key={task.id} className={DATA_CARD}>
                  <div className={DATA_CARD_TOP}>
                    <span className={DATA_CARD_NAME}>{task.name}</span>
                    <span className={PANEL_COUNT}>{task.progress}%</span>
                  </div>
                  <div className="mt-1.5">
                    <Meter small percent={task.progress} label={`คืบหน้า ${task.progress}%`} />
                  </div>
                  <div className={DATA_CARD_ROW}>
                    <span>คงเหลือ</span>
                    <span className={`${MONO} ${remaining < 0 ? 'text-danger' : 'text-ink'}`}>
                      {money(remaining)}
                    </span>
                  </div>
                  {canSeePrice && task.actualCostSatang !== null && task.budgetSatang !== null && (
                    <div className={DATA_CARD_ROW}>
                      <span>ใช้ไป / งบ</span>
                      <span className={`${MONO} text-ink`}>
                        {money(task.actualCostSatang)} / {money(task.budgetSatang)}
                      </span>
                    </div>
                  )}
                  {canUpdate && (
                    <div className={`${ROW_ACTIONS} mt-2`}>
                      <button
                        type="button"
                        className={MINI_NUM}
                        aria-label={`ลดความคืบหน้า ${task.name} 10 เปอร์เซ็นต์`}
                        disabled={busy}
                        onClick={() => onUpdateProgress(task.id, -10)}
                      >
                        −10
                      </button>
                      <button
                        type="button"
                        className={MINI_NUM}
                        aria-label={`เพิ่มความคืบหน้า ${task.name} 10 เปอร์เซ็นต์`}
                        disabled={busy}
                        onClick={() => onUpdateProgress(task.id, 10)}
                      >
                        +10
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
