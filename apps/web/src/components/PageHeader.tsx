import type { ReactNode } from 'react';

type Props = {
  title: string;
  context?: ReactNode;
  sub?: string;
  actions?: ReactNode;
};

export function PageHeader({ title, context, sub, actions }: Props) {
  return (
    <header className="page-head">
      <div>
        {context && <div className="page-context">{context}</div>}
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}
