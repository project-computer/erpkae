import type { ReactNode } from 'react';

type Props = {
  title: string;
  context?: ReactNode;
  sub?: string;
  actions?: ReactNode;
};

export function PageHeader({ title, context, sub, actions }: Props) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4 max-mobile:flex-col max-mobile:items-stretch">
      <div>
        {context && (
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-caption text-sub">
            {context}
          </div>
        )}
        <h1 className="text-display text-balance">{title}</h1>
        {sub && <p className="mt-1 text-small text-sub text-pretty">{sub}</p>}
      </div>
      {actions && (
        <div className="flex flex-none items-center gap-2 max-mobile:justify-start">{actions}</div>
      )}
    </header>
  );
}
