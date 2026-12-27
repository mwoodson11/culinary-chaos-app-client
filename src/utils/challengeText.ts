import type { Challenge, ChallengeStatus, ParticipantProgress } from "../types/game";

const ALPHABET_LENGTH = 26;

export const LIVE_CHALLENGE_STATUSES: ChallengeStatus[] = ["open", "countdown", "running", "judging"];

export function isChallengeLive(challenge: Challenge | null): challenge is Challenge {
  return Boolean(challenge && LIVE_CHALLENGE_STATUSES.includes(challenge.status));
}

// A participant's score as shown on the card, the host panel, and results.
export function formatChallengeScore(
  challenge: Challenge,
  progress: ParticipantProgress | undefined,
): string {
  if (!progress) return "";
  switch (challenge.game) {
    case "alphabet":
      return progress.finished && progress.finishedAt !== undefined
        ? `${(progress.finishedAt / 1000).toFixed(2)}s`
        : `${progress.score}/${ALPHABET_LENGTH} letters`;
    case "quickMaths":
    case "colorScheme":
      return `${progress.score} correct`;
    case "reflex":
      return `${progress.score} round ${progress.score === 1 ? "win" : "wins"}`;
    default:
      return "";
  }
}

function listNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const CANCEL_TEXT: Record<NonNullable<Challenge["cancelReason"]>, string> = {
  host: "The host cancelled this challenge.",
  timeUp: "Cancelled — time's up.",
  gameEnded: "Cancelled — the game ended.",
  notEnoughPlayers: "Cancelled — not enough players joined.",
  effectsLocked: "Cancelled — buffs and debuffs are off.",
};

// One line saying how a finished challenge turned out, from `viewer`'s seat
// (null for the host).
export function challengeOutcome(challenge: Challenge, viewer: string | null): string {
  if (challenge.status === "cancelled") return CANCEL_TEXT[challenge.cancelReason ?? "host"];
  const { winners } = challenge;
  if (winners.length === 0) return "No winner this time.";
  return `${winnersText(winners, viewer)}${challenge.rewardVoided ? " No reward was given: buffs and debuffs are off." : ""}`;
}

function winnersText(winners: string[], viewer: string | null): string {
  if (viewer && winners.includes(viewer)) {
    return winners.length === 1 ? "You won!" : `You tied for the win with ${listNames(winners.filter((w) => w !== viewer))}!`;
  }
  return `${listNames(winners)} won!`;
}
