import { useMemo } from 'react';
import { daysText, LOW_STOCK, money, moneyOrDash, num, percent, qtyText, timeText } from '../lib/format';
import type { InventoryItem, Project, Requisition, Role } from '../types';
import { EmptyState } from '../components/EmptyState';
import { Meter } from '../components/Meter';
import { PageHeader } from '../components/PageHeader';
import { StatusPill } from '../components/StatusPill';

type Props = {
  project?: Project;
  requisitions: Requisition[];
  inventory: InventoryItem[];
  role: Role;
  canSeePrice: boolean;
  loading: boolean;
  onOpenReq: (id: string) => void;
};

export function OverviewPage({
  project,
  requisitions,
  inventory,
  role,
  canSeePrice,
  loading,
  onOpenReq,
}: Props) {
  const summary = useMemo(() => {
    const tasks = project?.tasks ?? [];
    const budget = tasks.reduce((s, t) => s + t.budget, 0);
    const actual = tasks.reduce((s, t) => s + t.actualCost, 0);
    return {
      budget,
      actual,
      remaining: budget - actual,
      percent: percent(actual, budget),
      progress:
        tasks.length > 0
          ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / tasks.length)
          : 0,
    };
  }, [project]);

  const pending = useMemo(() => {
    const rank = (r: Requisition) =>
      role === 'admin'
        ? r.status === 'pending_admin'
          ? 0
          : 1
        : role === 'warehouse'
          ? r.status === 'pending_warehouse'
            ? 0
            : 1
          : 0;
    return requisitions
      .filter((r) => r.status === 'pending_admin' || r.status === 'pending_warehouse')
      .sort((a, b) => rank(a) - rank(b));
  }, [requisitions, role]);

  const lowStock = useMemo(
    () => inventory.filter((i) => i.stock <= LOW_STOCK).sort((a, b) => a.stock - b.stock),
    [inventory]
  );

  const recent = requisitions.slice(0, 5);

  return (
    <>
      <PageHeader
        title="ภาพรวมโครงการ"
        context={
          <>
            <span>{project?.name ?? 'โครงการ'}</span>
            <span className="context-sep">·</span>
            <span>{daysText(project?.remainingDays)}</span>
          </>
        }
      />

      <section className="hero" aria-label="สรุปโครงการ" data-sample="seed project">
        <div className="hero-figure">
          <p className="hero-label">{canSeePrice ? 'งบประมาณคงเหลือ' : 'ใช้งบแล้ว'}</p>
          <p className="hero-big">
            {canSeePrice ? money(summary.remaining) : `${summary.percent}%`}
          </p>
          <Meter
            percent={summary.percent}
            over={summary.remaining < 0}
            label={`ใช้งบ ${summary.percent}%`}
          />
        </div>
        <div className="hero-grid">
          {canSeePrice && (
            <div className="kpi">
              <span className="kpi-label">ใช้งบแล้ว</span>
              <span className="kpi-value">{summary.percent}%</span>
            </div>
          )}
          <div className="kpi">
            <span className="kpi-label">ความคืบหน้า</span>
            <span className="kpi-value">{summary.progress}%</span>
          </div>
          {canSeePrice && (
            <div className="kpi">
              <span className="kpi-label">งบรวม BOQ</span>
              <span className="kpi-value">{money(summary.budget)}</span>
            </div>
          )}
          {canSeePrice && (
            <div className="kpi">
              <span className="kpi-label">ใช้จริง</span>
              <span className="kpi-value">{money(summary.actual)}</span>
            </div>
          )}
        </div>
      </section>

      <div className="overview-grid">
        <section className="panel" aria-label="รายการรอดำเนินการ">
          <div className="panel-head">
            <h2 className="panel-title">รอดำเนินการ</h2>
            <span className="panel-count">{pending.length}</span>
          </div>
          <div className="panel-body">
            {loading ? (
              <>
                <span className="skeleton sk-line sk-w60" />
                <span className="skeleton sk-line sk-w90" />
                <span className="skeleton sk-line sk-w40" />
              </>
            ) : pending.length === 0 ? (
              <EmptyState title="ไม่มีรายการค้าง" />
            ) : (
              pending.slice(0, 6).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="ui-dim ui-focus pending-item"
                  onClick={() => onOpenReq(r.id)}
                >
                  <span className="pending-main">
                    <span className="pending-title">{r.itemName}</span>
                    <span className="pending-sub">
                      {r.taskName} · {qtyText(r.qty, r.unit)}
                      {canSeePrice ? ` · ${moneyOrDash(r.totalCost)}` : ''}
                    </span>
                  </span>
                  <StatusPill status={r.status} />
                </button>
              ))
            )}
          </div>
        </section>

        <section className="panel" aria-label="วัสดุสต็อกต่ำ">
          <div className="panel-head">
            <h2 className="panel-title">สต็อกต่ำ</h2>
            <span className="panel-count">{lowStock.length}</span>
          </div>
          <div className="panel-body">
            {loading ? (
              <>
                <span className="skeleton sk-line sk-w60" />
                <span className="skeleton sk-line sk-w90" />
              </>
            ) : lowStock.length === 0 ? (
              <EmptyState title="สต็อกทุกรายการอยู่ในระดับปกติ" />
            ) : (
              lowStock.slice(0, 6).map((item) => (
                <div key={item.id} className="low-item">
                  <span className="low-name">{item.name}</span>
                  <span className="low-stock is-over">
                    {num(item.stock)} {item.unit}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="panel mt-5" aria-label="ใบเบิกล่าสุด">
        <div className="panel-head">
          <h2 className="panel-title">ใบเบิกล่าสุด</h2>
          <span className="panel-count">{recent.length}</span>
        </div>
        {loading ? (
          <div className="panel-body">
            <span className="skeleton sk-line sk-w70" />
            <span className="skeleton sk-line sk-w40" />
          </div>
        ) : recent.length === 0 ? (
          <EmptyState title="ยังไม่มีใบเบิก" />
        ) : (
          <>
            <div className="table-wrap hidden md:block">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>วัสดุ</th>
                    <th>หมวดงาน</th>
                    <th className="num">จำนวน</th>
                    <th>สถานะ</th>
                    {canSeePrice && <th className="num">มูลค่า</th>}
                    <th className="num">ยื่นเมื่อ</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r.id}>
                      <td>{r.itemName}</td>
                      <td>{r.taskName}</td>
                      <td className="num mono">{qtyText(r.qty, r.unit)}</td>
                      <td>
                        <StatusPill status={r.status} />
                      </td>
                      {canSeePrice && <td className="num mono">{moneyOrDash(r.totalCost)}</td>}
                      <td className="num">{timeText(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:hidden">
              {recent.map((r) => (
                <div key={r.id} className="data-card">
                  <div className="data-card-top">
                    <span className="data-card-name">{r.itemName}</span>
                    <StatusPill status={r.status} />
                  </div>
                  <div className="data-card-row">
                    <span>{r.taskName}</span>
                    <span className="mono">{qtyText(r.qty, r.unit)}</span>
                  </div>
                  <div className="data-card-row">
                    <span>{timeText(r.createdAt)}</span>
                    {canSeePrice && <span className="mono">{moneyOrDash(r.totalCost)}</span>}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
