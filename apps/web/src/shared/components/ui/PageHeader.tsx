import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

type Props = {
  title: string;
  icon?: IconName;
  context?: ReactNode;
  sub?: string;
  actions?: ReactNode;
};

export function PageHeader({ title, icon, context, sub, actions }: Props) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 max-mobile:flex-col max-mobile:items-stretch">
      <div className="flex min-w-0 items-start gap-3.5">
        {icon && (
          <span
            className="grid h-11 w-11 flex-none place-items-center rounded-[13px] bg-accent text-on-accent"
            aria-hidden="true"
          >
            <Icon name={icon} size={22} />
          </span>
        )}
        <div className="min-w-0">
          {context && (
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-caption text-sub">
              {context}
            </div>
          )}
          <h1 className="text-hero text-ink">{title}</h1>
          {sub && <p className="mt-1 max-w-[620px] text-sm text-sub text-pretty">{sub}</p>}
        </div>
      </div>
      {actions && (
        <div className="flex flex-none flex-wrap items-center gap-2 max-mobile:justify-start">
          {actions}
        </div>
      )}
    </header>
  );
}
