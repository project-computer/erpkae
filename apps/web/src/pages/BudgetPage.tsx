import { useId, useMemo, useState, type FormEvent } from 'react';
import { api } from '../api';
import { Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { Meter } from '../components/Meter';
import { PageHeader } from '../components/PageHeader';
import { daysText, money, percent } from '../lib/format';
import type { Project, Role } from '../types';

type Props = {
  project?: Project;
  role: Role;
  canSeePrice: boolean;
  loading: boolean;
  busy: boolean;
  run: <T>(task: () => Promise<T>) => Promise<T | null>;
  notify: (message: string, tone?: 'success' | 'danger') => void;
  error: string | null;
  clearError: () => void;
};

export function BudgetPage({
  project,
  role,
  canSeePrice,
  loading,
  busy,
  run,
  notify,
  error,
  clearError,
}: Props) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');
  const [days, setDays] = useState('');
  const titleId = useId();

  const summary = useMemo(() => {
    const tasks = project?.tasks ?? [];
    const total = tasks.reduce((s, t) => s + t.budget, 0);
    const actual = tasks.reduce((s, t) => s + t.actualCost, 0);
    return {
      budget: total,
      actual,
      remaining: total - actual,
      percent: percent(actual, total),
      progress:
        tasks.length > 0
          ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / tasks.length)
          : 0,
    };
  }, [project]);

  const canAddTask = role === 'office';


  const openForm = () => {
    clearError();
    setName('');
    setBudget('');
    setDays('');
    setOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!project || !name.trim() || Number(budget) <= 0) return;
    const result = await run(() =>
      api.addTask(project.id, {
        name: name.trim(),
        budget: Number(budget),
        durationDays: days ? Number(days) : undefined,
      })
    );
    if (result) {
      notify('เพิ่มหมวดงานแล้ว');
      setOpen(false);
    }
  };

  return (
    <>
      <PageHeader
        title="งบประมาณ"
        context={
          <>
            <span>{project?.name ?? 'โครงการ'}</span>
            <span className="context-sep">·</span>
            <span>{daysText(project?.remainingDays)}</span>
          </>
        }
        actions={
          canAddTask ? (
            <button type="button" className="ui-press ui-focus btn btn-primary" onClick={openForm}>
              เพิ่มหมวดงาน
            </button>
          ) : undefined
        }
      />

      <section className="hero" aria-label="สรุปงบประมาณ">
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

      <section className="panel mt-4" aria-label="งบประมาณรายหมวดงาน">
        <div className="panel-head">
          <h2 className="panel-title">งบประมาณรายหมวดงาน</h2>
          <span className="panel-count">{project?.tasks.length ?? 0}</span>
        </div>

        {loading ? (
          <div className="panel-body">
            <span className="skeleton sk-line sk-w70" />
            <span className="skeleton sk-line sk-w40" />
          </div>
        ) : !project || project.tasks.length === 0 ? (
          <EmptyState title="ยังไม่มีหมวดงาน" text="เพิ่มหมวดงานเพื่อเริ่มคุมงบประมาณ" />
        ) : (
          <>
            <div className="table-wrap hidden md:block">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>หมวดงาน</th>
                    <th>ความคืบหน้า</th>
                    <th className="num">คงเหลือ</th>
                    {canSeePrice && <th className="num">ใช้ไป / งบ</th>}
                    {role === 'engineer' && <th className="actions-col">อัปเดต</th>}
                  </tr>
                </thead>
                <tbody>
                  {project.tasks.map((task) => {
                    const remaining = task.budget - task.actualCost;
                    return (
                      <tr key={task.id}>
                        <td>{task.name}</td>
                        <td>
                          <div className="flex w-40 items-center gap-2">
                            <span className="min-w-0 flex-1">
                              <Meter
                                small
                                percent={task.progress}
                                label={`คืบหน้า ${task.progress}%`}
                              />
                            </span>
                            <span className="mono text-caption whitespace-nowrap">
                              {task.progress}%
                            </span>
                          </div>
                        </td>
                        <td className={`num mono ${remaining < 0 ? 'is-over' : ''}`}>
                          {money(remaining)}
                        </td>
                        {canSeePrice && (
                          <td className="num mono">
                            {money(task.actualCost)} / {money(task.budget)}
                          </td>
                        )}
                        {role === 'engineer' && (
                          <td className="actions-col">
                            <div className="row-actions">
                              <button
                                type="button"
                                className="ui-press ui-focus mini"
                                aria-label={`ลดความคืบหน้า ${task.name} 10 เปอร์เซ็นต์`}
                                disabled={busy}
                                onClick={() => void run(() => api.updateProgress(task.id, -10))}
                              >
                                −10
                              </button>
                              <button
                                type="button"
                                className="ui-press ui-focus mini"
                                aria-label={`เพิ่มความคืบหน้า ${task.name} 10 เปอร์เซ็นต์`}
                                disabled={busy}
                                onClick={() => void run(() => api.updateProgress(task.id, 10))}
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
                const remaining = task.budget - task.actualCost;
                return (
                  <div key={task.id} className="data-card">
                    <div className="data-card-top">
                      <span className="data-card-name">{task.name}</span>
                      <span className="panel-count">{task.progress}%</span>
                    </div>
                    <div className="mt-1.5">
                      <Meter small percent={task.progress} label={`คืบหน้า ${task.progress}%`} />
                    </div>
                    <div className="data-card-row">
                      <span>คงเหลือ</span>
                      <span className={`mono ${remaining < 0 ? 'is-over' : ''}`}>
                        {money(remaining)}
                      </span>
                    </div>
                    {canSeePrice && (
                      <div className="data-card-row">
                        <span>ใช้ไป / งบ</span>
                        <span className="mono">
                          {money(task.actualCost)} / {money(task.budget)}
                        </span>
                      </div>
                    )}
                    {role === 'engineer' && (
                      <div className="row-actions mt-2">
                        <button
                          type="button"
                          className="ui-press ui-focus mini"
                          aria-label={`ลดความคืบหน้า ${task.name} 10 เปอร์เซ็นต์`}
                          disabled={busy}
                          onClick={() => void run(() => api.updateProgress(task.id, -10))}
                        >
                          −10
                        </button>
                        <button
                          type="button"
                          className="ui-press ui-focus mini"
                          aria-label={`เพิ่มความคืบหน้า ${task.name} 10 เปอร์เซ็นต์`}
                          disabled={busy}
                          onClick={() => void run(() => api.updateProgress(task.id, 10))}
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

      <Dialog open={open} onClose={() => setOpen(false)} labelledBy={titleId} variant="form">
        <form className="modal-card" onSubmit={(e) => void handleSubmit(e)}>
          <div className="modal-head">
            <h2 id={titleId} className="modal-title">
              เพิ่มหมวดงาน
            </h2>
          </div>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">ชื่อหมวดงาน</span>
              <input
                className="input ui-field"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <div className="field-row">
              <label className="field">
                <span className="field-label">งบประมาณ (บาท)</span>
                <input
                  className="input ui-field"
                  type="number"
                  min={1}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  required
                />
              </label>
              <label className="field field-qty">
                <span className="field-label">ระยะเวลา (วัน)</span>
                <input
                  className="input ui-field"
                  type="number"
                  min={1}
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                />
              </label>
            </div>
          </div>
          {error && <p className="preview-warn">{error}</p>}
          <div className="modal-actions">
            <button
              type="button"
              className="ui-press ui-focus btn btn-secondary"
              onClick={() => setOpen(false)}
            >
              ยกเลิก
            </button>
            <button type="submit" className="ui-press ui-focus btn btn-primary" disabled={busy}>
              {busy ? 'กำลังบันทึก…' : 'เพิ่มหมวดงาน'}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
