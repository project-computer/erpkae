import type { ReqStatus } from '../types';

const STEPS = ['ยื่นใบเบิก', 'อนุมัติ', 'จ่ายของ'] as const;

type StepState = 'done' | 'current' | 'fail' | 'todo';

function stateFor(index: number, status: ReqStatus): StepState {
  if (status === 'rejected') return index === 0 ? 'done' : index === 1 ? 'fail' : 'todo';
  if (status === 'pending_admin') return index === 0 ? 'done' : index === 1 ? 'current' : 'todo';
  if (status === 'pending_warehouse') return index < 2 ? 'done' : 'current';
  return 'done';
}

export function WorkflowSteps({ status }: { status: ReqStatus }) {
  return (
    <ol className="steps" aria-label="ขั้นตอนใบเบิก">
      {STEPS.map((label, i) => {
        const state = stateFor(i, status);
        return (
          <li
            key={label}
            className={`step is-${state}`}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className="step-dot" aria-hidden="true">
              {state === 'done' ? '✓' : state === 'fail' ? '✕' : state === 'current' ? '●' : i + 1}
            </span>
            <span className="step-label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
