export interface BetterUIStatic {
  init: (root?: Document | HTMLElement) => { destroy: () => void };
  segmented: (
    el: HTMLElement,
    opts?: { onChange?: (index: number, btn: HTMLButtonElement) => void }
  ) => { select: (index: number) => void; destroy: () => void };
  runWithState: (
    btn: HTMLElement,
    task: () => Promise<unknown>,
    opts?: { doneMs?: number; onError?: (err: unknown) => void }
  ) => Promise<unknown>;
  shake: (el: HTMLElement) => void;
  swap: (el: HTMLElement, ms?: number) => void;
  originFrom: (pop: HTMLElement, trigger: HTMLElement) => void;
  pressScale: (el: HTMLElement) => string;
}
