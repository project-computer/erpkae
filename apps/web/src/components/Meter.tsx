type Props = {
  percent: number;
  over?: boolean;
  small?: boolean;
  label: string;
};

export function Meter({ percent, over = false, small = false, label }: Props) {
  const width = Math.min(100, Math.max(0, percent));
  return (
    <div className={`meter ${small ? 'meter-sm' : ''}`} role="img" aria-label={label}>
      <span className={`meter-fill ${over ? 'is-over' : ''}`} style={{ width: `${width}%` }} />
    </div>
  );
}
