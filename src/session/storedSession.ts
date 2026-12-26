import type { Role } from "../types/game";

// The seat this tab holds (session-restore spec). Kept in sessionStorage so a
// reload rejoins automatically, while separate tabs (one browser, several
// players) stay independent. Storage can be unavailable or throw (private
// mode, blocked site data), so every access is guarded and failure just means
// "no stored session".
const KEY = "culinary-chaos:session";

export interface StoredSession {
  gameid: string;
  token: string;
  role: Role;
}

function isStoredSession(value: unknown): value is StoredSession {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.gameid === "string" &&
    typeof candidate.token === "string" &&
    (candidate.role === "host" || candidate.role === "player")
  );
}

export function readStoredSession(): StoredSession | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isStoredSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeStoredSession(session: StoredSession): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Without storage the session just won't survive a reload; the take-over
    // list still lets the player back in.
  }
}

export function clearStoredSession(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}
