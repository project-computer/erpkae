/**
 * Motion vocabulary. Durations are short because they accompany actions, not
 * tell stories. Reduced-motion replaces travel with crossfades; it never removes
 * feedback.
 */
export const motion = {
  pressDown: '80ms',
  release: '520ms',
  hover: '200ms',
  focus: '160ms',
  state: '260ms',
  enter: '180ms',
  easeStandard: 'cubic-bezier(0.2, 0, 0, 1)',
  easeColor: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
} as const;
