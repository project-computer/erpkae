type Props = {
  percent: number;
  over?: boolean;
  small?: boolean;
  label: string;
};

export function Meter({ percent, over = false, small = false, label }: Props) {
  const width = Math.min(100, Math.max(0, percent));
  return (
    <div
      className={`relative overflow-hidden rounded-pill bg-muted ${small ? 'h-[3px]' : 'h-1'}`}
      role="img"
      aria-label={label}
    >
      <span
        className={`block h-full rounded-pill transition-[width] duration-[400ms] ease-standard ${
          over ? 'bg-danger text-danger' : 'bg-sage'
        }`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}
