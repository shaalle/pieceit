import { useEffect, useState } from 'react';
import { formatTime } from '../lib/puzzle';

/** Live timer display; reads an exact stopwatch so it never drifts. */
export default function GameTimer({ get, running }: { get: () => number; running: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!running) {
      tick((t) => t + 1);
      return;
    }
    const id = setInterval(() => tick((t) => t + 1), 250);
    return () => clearInterval(id);
  }, [running]);
  return (
    <span className="tabular-nums" role="timer" aria-label={`Time ${formatTime(get())}`}>
      {formatTime(get())}
    </span>
  );
}
