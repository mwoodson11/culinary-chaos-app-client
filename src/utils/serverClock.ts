// The server's time, worked out from the clock messages it sends. Expiry times
// come from the server, so this device's own clock can't be trusted for them
// (countdowns spec).
const SAMPLE_COUNT = 10;

let samples: number[] = [];

export function recordServerTime(serverTime: number | undefined): void {
  if (serverTime === undefined) return;
  samples = [...samples, serverTime - Date.now()].slice(-SAMPLE_COUNT);
}

// Network delay only ever makes a sample too low, so the highest is the closest.
export function serverNow(): number {
  return Date.now() + (samples.length > 0 ? Math.max(...samples) : 0);
}

export function resetServerClock(): void {
  samples = [];
}
