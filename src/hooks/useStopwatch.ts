import { useCallback, useRef, useState } from 'react';

/** Pausable stopwatch. `get()` is always exact; `running` drives UI. */
export function useStopwatch(initialMs = 0) {
  const acc = useRef(initialMs);
  const since = useRef<number | null>(null);
  const [running, setRunning] = useState(false);

  const get = useCallback(() => acc.current + (since.current !== null ? performance.now() - since.current : 0), []);
  const start = useCallback(() => {
    if (since.current === null) {
      since.current = performance.now();
      setRunning(true);
    }
  }, []);
  const pause = useCallback(() => {
    if (since.current !== null) {
      acc.current += performance.now() - since.current;
      since.current = null;
      setRunning(false);
    }
  }, []);
  const reset = useCallback((ms = 0) => {
    acc.current = ms;
    since.current = null;
    setRunning(false);
  }, []);
  return { get, start, pause, reset, running };
}
