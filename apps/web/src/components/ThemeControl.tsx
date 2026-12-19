import type { ThemeMode } from '../hooks/useTheme';

const THEMES: { id: ThemeMode; label: string }[] = [
  { id: 'system', label: 'ระบบ' },
  { id: 'light', label: 'สว่าง' },
  { id: 'dark', label: 'มืด' },
];

export function ThemeControl({
  mode,
  onChange,
}: {
  mode: ThemeMode;
  onChange: (mode: ThemeMode) => void;
}) {
  return (
    <div className="theme-seg" role="group" aria-label="ธีม">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          className="ui-press ui-focus theme-btn"
          aria-pressed={mode === t.id}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
