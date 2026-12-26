import type { RejoinSnapshot, RulesStep } from "../types/game";

export interface RestoreTarget {
  route: string;
  gameStarted: boolean;
  rulesStep: RulesStep;
  gameLive: boolean;
}

// Maps a rejoin snapshot to the screen (and the flags each screen keys off)
// the game is actually on, so a reload lands exactly where the player was.
export function restoreTarget(snapshot: RejoinSnapshot): RestoreTarget {
  if (snapshot.gameEnded) {
    return { route: "/game/results", gameStarted: true, rulesStep: "countdown", gameLive: true };
  }
  switch (snapshot.phase) {
    case "playing":
      return { route: "/game/play", gameStarted: true, rulesStep: "countdown", gameLive: true };
    case "countdown":
    case "rules":
    case "intro":
      return {
        route: "/game/rules",
        gameStarted: true,
        rulesStep: snapshot.phase === "countdown" ? "countdown" : snapshot.phase,
        gameLive: false,
      };
    default:
      return { route: "/lobby", gameStarted: false, rulesStep: "intro", gameLive: false };
  }
}
