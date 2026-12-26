import { useEffect, useRef, useState } from "react";

// Seconds left from `durationMs`, ticking every 250ms; calls `onDone` once
// when it reaches zero. Restarts whenever `resetKey` changes.
export function useCountdown(durationMs: number, onDone: () => void, resetKey: unknown = 0): number {
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const endsAt = Date.now() + durationMs;
    let finished = false;
    setRemainingMs(durationMs);
    const interval = setInterval(() => {
      const left = Math.max(0, endsAt - Date.now());
      setRemainingMs(left);
      if (left === 0 && !finished) {
        finished = true;
        clearInterval(interval);
        doneRef.current();
      }
    }, 250);
    return () => clearInterval(interval);
  }, [durationMs, resetKey]);

  return Math.ceil(remainingMs / 1000);
}
