import type { ReactNode } from 'react';

type Props = {
  title: string;
  context?: ReactNode;
  sub?: string;
  actions?: ReactNode;
};

export function PageHeader({ title, context, sub, actions }: Props) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3 max-mobile:flex-col max-mobile:items-stretch">
      <div className="min-w-0">
        {context && (
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-caption text-sub">
            {context}
          </div>
        )}
        <h1 className="text-display">{title}</h1>
        {sub && <p className="mt-1 text-small text-sub text-pretty">{sub}</p>}
      </div>
      {actions && (
        <div className="flex flex-none flex-wrap items-center gap-2 max-mobile:justify-start">
          {actions}
        </div>
      )}
    </header>
  );
}
