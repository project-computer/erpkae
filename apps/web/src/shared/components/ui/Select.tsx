import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  SELECT_EMPTY,
  SELECT_OPTION,
  SELECT_PANEL,
  SELECT_TRIGGER,
  SELECT_TRIGGER_QUIET,
} from '@/shared/components/form/styles';
import { Icon } from './Icon';

export type SelectOption = { value: string; label: string };

type Props = {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  labelledBy?: string;
  /** Accessible name when the trigger has no visible label (the quiet variant in a page header). */
  ariaLabel?: string;
  name?: string;
  disabled?: boolean;
  placeholder?: string;
  /** `quiet` reads as caption text inside a line; the default is a bordered form control. */
  variant?: 'default' | 'quiet';
  /** Widens the list so long option labels stay readable under a narrow trigger. */
  panelMinWidth?: number;
};

const PANEL_GAP = 4;
const VIEWPORT_MARGIN = 8;
const PANEL_MAX_HEIGHT = 240;

/**
 * Select-only combobox: a button trigger plus a top-layer listbox popover.
 * The native <select> popup is OS-rendered and ignores the theme; this one
 * matches the design system, aligns to the trigger width and keeps full
 * keyboard support (arrows, Home/End, typeahead, Enter/Space, Esc, Tab).
 */
export function Select({
  value,
  options,
  onChange,
  labelledBy,
  ariaLabel,
  name,
  disabled = false,
  placeholder,
  variant = 'default',
  panelMinWidth = 0,
}: Props) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const typeaheadRef = useRef('');
  const typeaheadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listId = useId();
  const optionId = (index: number) => `${listId}-opt-${index}`;

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const close = useCallback(() => setOpen(false), []);

  const openList = useCallback(() => {
    if (disabled) return;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }, [disabled, selectedIndex]);

  const choose = useCallback(
    (index: number) => {
      const option = options[index];
      if (option && option.value !== value) onChange(option.value);
      setOpen(false);
      triggerRef.current?.focus();
    },
    [onChange, options, value]
  );

  // Position the top-layer panel against the trigger.
  const place = useCallback(() => {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) return;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - PANEL_GAP - VIEWPORT_MARGIN;
    const spaceAbove = rect.top - PANEL_GAP - VIEWPORT_MARGIN;
    const width = Math.max(rect.width, panelMinWidth);
    panel.style.width = `${width}px`;
    panel.style.maxHeight = `${Math.max(
      64,
      Math.min(PANEL_MAX_HEIGHT, Math.max(spaceBelow, spaceAbove))
    )}px`;
    const height = panel.offsetHeight;
    const above = spaceBelow < height && spaceAbove > spaceBelow;
    const top = above
      ? Math.max(VIEWPORT_MARGIN, rect.top - PANEL_GAP - height)
      : Math.min(window.innerHeight - VIEWPORT_MARGIN - height, rect.bottom + PANEL_GAP);
    // A widened panel must not run off the right edge of the viewport.
    const left = Math.max(VIEWPORT_MARGIN, Math.min(rect.left, window.innerWidth - VIEWPORT_MARGIN - width));
    panel.style.top = `${top}px`;
    panel.style.left = `${left}px`;
    panel.style.setProperty('--ui-origin', above ? 'bottom center' : 'top center');
  }, [panelMinWidth]);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (open) {
      if (!panel.matches(':popover-open')) panel.showPopover();
      place();
    } else if (panel.matches(':popover-open')) {
      panel.hidePopover();
    }
  }, [open, place]);

  // Light dismiss (click outside) and native Esc close the popover; mirror that into state.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const onToggle = () => {
      if (!panel.matches(':popover-open')) setOpen(false);
    };
    panel.addEventListener('toggle', onToggle);
    return () => panel.removeEventListener('toggle', onToggle);
  }, []);

  // Keep the panel anchored while its scroll container or the window moves.
  useEffect(() => {
    if (!open) return;
    const onMove = () => place();
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, place]);

  // Keep the active option visible inside the panel.
  useEffect(() => {
    if (!open) return;
    const option = panelRef.current?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`
    );
    option?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);

  useEffect(
    () => () => {
      if (typeaheadTimer.current) clearTimeout(typeaheadTimer.current);
    },
    []
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const lastIndex = options.length - 1;

    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openList();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (lastIndex >= 0) setActiveIndex((i) => (i >= lastIndex ? 0 : i + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (lastIndex >= 0) setActiveIndex((i) => (i <= 0 ? lastIndex : i - 1));
        break;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setActiveIndex(Math.max(0, lastIndex));
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        choose(activeIndex);
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        close();
        break;
      case 'Tab':
        close();
        break;
      default: {
        if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) break;
        typeaheadRef.current += e.key.toLocaleLowerCase('th');
        if (typeaheadTimer.current) clearTimeout(typeaheadTimer.current);
        typeaheadTimer.current = setTimeout(() => {
          typeaheadRef.current = '';
        }, 500);
        const query = typeaheadRef.current;
        for (let step = 1; step <= options.length; step++) {
          const i = (activeIndex + step) % options.length;
          if (options[i]?.label.toLocaleLowerCase('th').startsWith(query)) {
            setActiveIndex(i);
            break;
          }
        }
        break;
      }
    }
  };

  return (
    <>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        className={variant === 'quiet' ? SELECT_TRIGGER_QUIET : SELECT_TRIGGER}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : ariaLabel}
        aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={handleKeyDown}
      >
        <span
          className={`min-w-0 overflow-hidden text-ellipsis whitespace-nowrap ${
            selected || variant === 'quiet' ? '' : 'text-faint'
          }`}
        >
          {selected?.label ?? placeholder ?? ''}
        </span>
        <Icon
          name="chevron"
          size={14}
          className={`text-sub transition-transform duration-[var(--motion-state)] ease-standard ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      <div
        ref={panelRef}
        id={listId}
        role="listbox"
        popover="auto"
        className={SELECT_PANEL}
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : ariaLabel}
      >
        {open &&
          (options.length === 0 ? (
          <div className={SELECT_EMPTY}>ไม่มีตัวเลือก</div>
        ) : (
          options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <div
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={isSelected}
                data-index={index}
                className={`${SELECT_OPTION} ${index === activeIndex ? 'bg-accent text-on-accent' : ''} ${
                  isSelected ? 'font-semibold' : ''
                }`}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(index)}
              >
                <span className="min-w-0">{option.label}</span>
                {isSelected && <Icon name="check" size={14} className="text-action" />}
              </div>
            );
          })))}
      </div>
    </>
  );
}
