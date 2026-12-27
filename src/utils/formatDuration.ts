// A message that arrives faster than recent ones can put the expiry slightly
// past an effect's full length, which would round up to an extra second.
const NETWORK_SLACK_MS = 250;

export function secondsUntil(time: number, now: number): number {
  return Math.max(0, Math.ceil((time - now - NETWORK_SLACK_MS) / 1000));
}

export function formatRemaining(expiresAt: number, now: number): string {
  const totalSeconds = secondsUntil(expiresAt, now);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
