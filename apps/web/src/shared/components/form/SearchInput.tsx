import { Icon } from '@/shared/components/ui/Icon';
import { SEARCH_INPUT } from './styles';

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** Accessible name; the field has no visible label. */
  label: string;
};

/** Search field with its icon, for a panel header. */
export function SearchInput({ value, onChange, label }: Props) {
  return (
    <div className="relative flex min-w-[130px] flex-[0_1_210px] items-center">
      <Icon name="search" size={15} className="pointer-events-none absolute left-3 text-sub" />
      <input
        className={SEARCH_INPUT}
        type="search"
        name="q"
        autoComplete="off"
        maxLength={100}
        placeholder="ค้นหา…"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
