import { useEffect, useState } from 'react';

/**
 * Returns `value` only after it has stopped changing for `delay` ms. Used so typing in a search
 * box does not fire a server request on every keystroke.
 */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
