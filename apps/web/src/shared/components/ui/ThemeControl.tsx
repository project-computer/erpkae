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
      className={className ? `flex gap-0.5 px-0.5 ${className}` : 'flex gap-0.5 px-0.5'}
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
          className="ui-press ui-focus inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-control border-0 bg-transparent p-0 text-sub transition-colors duration-[var(--motion-hover)] ease-color hover:bg-muted hover:text-ink aria-pressed:bg-muted aria-pressed:text-ink"
        >
          <Icon name={t.icon} />
        </button>
      ))}
    </div>
  );
}
