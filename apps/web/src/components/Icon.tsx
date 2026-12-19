import type { ReactNode, SVGProps } from 'react';

export type IconName =
  | 'overview'
  | 'requisitions'
  | 'inventory'
  | 'budget'
  | 'search'
  | 'chevron'
  | 'back'
  | 'check'
  | 'alert'
  | 'close';

const paths: Record<IconName, ReactNode> = {
  overview: (
    <>
      <rect x="2.25" y="2.25" width="4.75" height="4.75" rx="1" />
      <rect x="9" y="2.25" width="4.75" height="4.75" rx="1" />
      <rect x="2.25" y="9" width="4.75" height="4.75" rx="1" />
      <rect x="9" y="9" width="4.75" height="4.75" rx="1" />
    </>
  ),
  requisitions: (
    <>
      <path d="M3.5 1.75h5.5l3.5 3.5v9h-9z" />
      <path d="M9 1.75v3.5h3.5" />
      <path d="M6 8.5h4M6 11h4" />
    </>
  ),
  inventory: (
    <>
      <path d="M8 1.75l5.75 3.1v6.3L8 14.25l-5.75-3.1v-6.3z" />
      <path d="M2.25 4.85L8 8l5.75-3.15" />
      <path d="M8 8v6.25" />
    </>
  ),
  budget: (
    <>
      <path d="M3 13.25V9M8 13.25V4.5M13 13.25V7" />
      <path d="M1.75 13.25h12.5" />
    </>
  ),
  search: (
    <>
      <circle cx="7" cy="7" r="4.25" />
      <path d="M10.25 10.25L14 14" />
    </>
  ),
  chevron: <path d="M4 6.25L8 10.25l4-4" />,
  back: <path d="M9.75 3.25L5 8l4.75 4.75" />,
  check: <path d="M3 8.5l3.25 3.25L13 4.75" />,
  alert: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.75v4M8 11.25h.01" />
    </>
  ),
  close: <path d="M4 4l8 8M12 4l-8 8" />,
};

type Props = { name: IconName; size?: number } & Omit<SVGProps<SVGSVGElement>, 'name'>;

export function Icon({ name, size = 16, ...rest }: Props) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}
