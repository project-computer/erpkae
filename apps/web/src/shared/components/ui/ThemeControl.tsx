import type { ThemeMode } from '@/shared/types/theme';
import { Icon, type IconName } from './Icon';

const THEMES: { id: ThemeMode; label: string; icon: IconName }[] = [
  { id: 'system', label: 'ธีมตามระบบ', icon: 'system' },
  { id: 'light', label: 'ธีมสว่าง', icon: 'light' },
  { id: 'dark', label: 'ธีมมืด', icon: 'dark' },
];

export function ThemeControl({
  mode,
  onChange,
  className,
}: {
  mode: ThemeMode;
  onChange: (mode: ThemeMode) => void;
  className?: string;
}) {
  return (
    <div
      className={
        className
          ? `inline-flex items-center gap-0.5 rounded-[10px] border border-line bg-raised p-0.5 ${className}`
          : 'inline-flex items-center gap-0.5 rounded-[10px] border border-line bg-raised p-0.5'
      }
      role="group"
      aria-label="ธีม"
    >
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          title={t.label}
          aria-label={t.label}
          aria-pressed={mode === t.id}
          onClick={() => onChange(t.id)}
          className="ui-press ui-focus inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[7px] border-0 bg-transparent p-0 text-sub transition-colors duration-[var(--motion-hover)] ease-color hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
        >
          <Icon name={t.icon} size={16} />
        </button>
      ))}
    </div>
  );
}
