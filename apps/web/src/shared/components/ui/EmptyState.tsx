import { Icon, type IconName } from './Icon';

export function EmptyState({
  title,
  text,
  icon = 'inbox',
}: {
  title: string;
  text?: string;
  icon?: IconName;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-[14px] border border-dashed border-line bg-canvas/60 px-4 py-9 text-center">
      <span
        className="mb-1.5 grid h-11 w-11 place-items-center rounded-[13px] bg-raised text-sub"
        aria-hidden="true"
      >
        <Icon name={icon} size={21} />
      </span>
      <p className="text-sm font-semibold text-ink">{title}</p>
      {text && <p className="max-w-[380px] text-caption text-sub text-balance">{text}</p>}
    </div>
  );
}
