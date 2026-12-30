import { MONO } from './styles';
import { Meter } from './Meter';

export type SummaryFact = {
  label: string;
  value: string;
  tone?: 'danger';
};

type Props = {
  ariaLabel: string;
  /** Lead figure: the one number that anchors the band. */
  label: string;
  value: string;
  /** Optional meter under the lead figure, with its percentage kept adjacent. */
  meter?: {
    percent: number;
    over?: boolean;
    /** Caption row above the meter when the lead figure is not the percentage itself. */
    caption?: string;
    label: string;
  };
  /** Supporting figures, separated by hairlines. Kept to three or fewer. */
  facts: SummaryFact[];
  sample?: string;
};

export function SummaryBand({ ariaLabel, label, value, meter, facts, sample }: Props) {
  return (
    <section
      className="relative flex flex-col gap-5 overflow-hidden rounded-[20px] border border-line bg-surface px-6 py-6 shadow-[0_1px_2px_rgb(15_23_42/0.04),0_16px_40px_-28px_rgb(15_23_42/0.25)] split:flex-row split:items-stretch split:justify-between split:gap-10 split:px-8 split:py-7"
      aria-label={ariaLabel}
      data-sample={sample}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-linear-to-r from-action via-action/35 to-transparent"
        aria-hidden="true"
      />
      <div className="min-w-0 split:max-w-[520px] split:flex-1">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-sub uppercase">{label}</p>
        <p
          className={`mt-2.5 font-mono text-[30px] leading-none font-bold tracking-[-0.03em] tabular-nums sm:text-[38px] ${
            meter ? 'mb-5' : ''
          }`}
        >
          {value}
        </p>
        {meter && (
          <div>
            {meter.caption && (
              <div className="mb-2 flex items-baseline justify-between gap-3 text-caption text-sub">
                <span>{meter.caption}</span>
                <span className={`${MONO} font-semibold text-ink`}>{meter.percent}%</span>
              </div>
            )}
            <Meter percent={meter.percent} over={meter.over} label={meter.label} />
          </div>
        )}
      </div>

      {facts.length > 0 && (
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-5 split:flex split:flex-none split:items-center split:gap-0 split:border-t-0 split:border-l split:pt-0 split:pl-10">
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="flex min-w-0 flex-col gap-1.5 split:min-w-[124px] split:border-l split:border-line split:px-6 split:first:border-l-0 split:first:pl-0 split:last:pr-0"
            >
              <span className="text-[11px] font-semibold tracking-[0.06em] text-sub uppercase">
                {fact.label}
              </span>
              <span
                className={`font-mono text-[20px] leading-none font-semibold whitespace-nowrap tabular-nums ${
                  fact.tone === 'danger' ? 'text-danger' : 'text-ink'
                }`}
              >
                {fact.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
