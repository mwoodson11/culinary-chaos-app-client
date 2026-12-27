import { useEffect, useReducer } from "react";
import { serverNow } from "../utils/serverClock";

// The server's time as of this redraw, redrawing every `intervalMs`.
export function useNow(intervalMs = 1000): number {
  const [, redraw] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    const interval = setInterval(redraw, intervalMs);
    return () => clearInterval(interval);
  }, [intervalMs]);

  return serverNow();
}
