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
      className="flex flex-col gap-5 rounded-hero border border-line bg-surface px-6 py-6 split:flex-row split:items-center split:justify-between split:gap-8 max-mobile:px-5 max-mobile:py-5"
      aria-label={ariaLabel}
      data-sample={sample}
    >
      <div className="min-w-0 split:flex-1 split:max-w-[420px]">
        <p className="text-label font-medium text-sub">{label}</p>
        <p className={`mt-1 font-mono text-hero tabular-nums ${meter ? 'mb-4' : ''}`}>{value}</p>
        {meter && (
          <div>
            {meter.caption && (
              <div className="mb-2 flex items-baseline justify-between gap-3 text-caption text-sub">
                <span>{meter.caption}</span>
                <span className={`${MONO} font-medium text-ink`}>{meter.percent}%</span>
              </div>
            )}
            <Meter percent={meter.percent} over={meter.over} label={meter.label} />
          </div>
        )}
      </div>

      {facts.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-x-6 gap-y-4 border-t border-line pt-5 split:flex split:flex-none split:items-stretch split:gap-0 split:border-t-0 split:border-l split:pt-0 split:pl-8">
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="flex min-w-0 flex-col gap-1 split:min-w-[112px] split:border-l split:border-line split:px-5 split:first:border-l-0 split:first:pl-0 split:last:pr-0"
            >
              <span className="text-label font-medium text-sub">{fact.label}</span>
              <span
                className={`font-mono text-h1 font-medium whitespace-nowrap tabular-nums ${
                  fact.tone === 'danger' ? 'text-danger' : ''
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
