import type { ReqStatus } from '../types';

const STEPS = ['ยื่นใบเบิก', 'อนุมัติ', 'จ่ายของ'] as const;

type StepState = 'done' | 'current' | 'fail' | 'todo';

function stateFor(index: number, status: ReqStatus): StepState {
  if (status === 'rejected') return index === 0 ? 'done' : index === 1 ? 'fail' : 'todo';
  if (status === 'pending_admin') return index === 0 ? 'done' : index === 1 ? 'current' : 'todo';
  if (status === 'pending_warehouse') return index < 2 ? 'done' : 'current';
  return 'done';
}

const STEP_STATE: Record<StepState, string> = {
  done: 'text-ink before:bg-positive',
  current: 'text-ink before:bg-positive',
  fail: 'text-sub before:bg-danger',
  todo: 'text-sub before:bg-line',
};

const DOT_STATE: Record<StepState, string> = {
  done: 'border-positive bg-positive text-on-positive',
  current: 'border-sage bg-surface text-sage-strong shadow-[0_0_0_3px_var(--success-soft)]',
  fail: 'border-danger bg-danger text-surface',
  todo: 'border-line-strong bg-surface',
};

export function WorkflowSteps({ status }: { status: ReqStatus }) {
  return (
    <ol className="mx-0 mt-1 mb-6 flex" aria-label="ขั้นตอนใบเบิก">
      {STEPS.map((label, i) => {
        const state = stateFor(i, status);
        return (
          <li
            key={label}
            className={`relative flex flex-1 flex-col items-center gap-1.5 text-center text-caption before:absolute before:top-2 before:right-[calc(50%_+_8px)] before:left-[calc(-50%_+_8px)] before:h-px before:content-[''] first:before:hidden ${STEP_STATE[state]}`}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span
              className={`relative z-[1] grid h-[17px] w-[17px] place-items-center rounded-pill border text-[10px] leading-none font-semibold ${DOT_STATE[state]}`}
              aria-hidden="true"
            >
              {state === 'done' ? '✓' : state === 'fail' ? '✕' : state === 'current' ? '●' : i + 1}
            </span>
            <span className="font-medium">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
