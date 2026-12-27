import { socket } from "../socket";
import { serverNow } from "../utils/serverClock";
import type {
  Challenge,
  ChallengeDisplayConfig,
  ChallengeDraft,
  ChallengeFormOptions,
  ChallengeMessage,
  ColorQuestion,
  ReflexPrompt,
  ReflexRoundResult,
  RejoinSnapshot,
} from "../types/game";

// Challenge state and actions (challenges spec, design D8), kept apart from
// the main store so it stays readable. Merged into gameSessionStore.

export interface ChallengeState {
  challenge: Challenge | null;
  challengeConfig: ChallengeDisplayConfig | null;
  // 3, 2, 1 while a challenge counts down; null otherwise.
  challengeCountdown: number | null;
  // Seconds left in a timed Standard Game; null when untimed or not running.
  challengeSecondsLeft: number | null;
  // When play began, by this device's clock.
  challengeStartedAt: number | null;
  // Set by a rejoin into a live challenge; asks the play screen to open its tab.
  resumeChallenge: boolean;
  pastChallenges: Challenge[];
  challengeFormOptions: ChallengeFormOptions | null;
  // This player's current round state for each game.
  alphabetScore: number;
  alphabetMiss: boolean;
  mathProblem: string | null;
  // Waiting out a wrong answer; ends when the next question arrives.
  answerLocked: boolean;
  mathFeedback: { correct: boolean } | null;
  colorQuestion: ColorQuestion | null;
  colorFeedback: { correct: boolean; matches: number } | null;
  reflexPrompt: ReflexPrompt | null;
  // This player pressed too soon and is out of the current round.
  reflexEarly: boolean;
  reflexResult: ReflexRoundResult | null;
  challengeNotice: string | null;
}

export interface ChallengeActions {
  activateChallenge: (draft: ChallengeDraft) => void;
  startChallenge: () => void;
  cancelChallenge: () => void;
  endChallenge: (winner: string | null) => void;
  joinChallenge: () => void;
  leaveChallenge: () => void;
  submitAlphabetLetter: (letter: string) => void;
  submitMathAnswer: (answer: number) => void;
  submitColorAnswer: (matches: number) => void;
  submitReflexPress: () => void;
  requestChallengeState: () => void;
  requestPastChallenges: () => void;
  clearChallengeNotice: () => void;
  clearResumeChallenge: () => void;
}

// Per-play state, cleared whenever a different challenge arrives or play begins.
const PLAY_RESET = {
  challengeCountdown: null,
  challengeSecondsLeft: null,
  challengeStartedAt: null,
  alphabetScore: 0,
  alphabetMiss: false,
  mathProblem: null,
  mathFeedback: null,
  answerLocked: false,
  colorQuestion: null,
  colorFeedback: null,
  reflexPrompt: null,
  reflexEarly: false,
  reflexResult: null,
} satisfies Partial<ChallengeState>;

export const CHALLENGE_RESET: ChallengeState = {
  ...PLAY_RESET,
  challenge: null,
  challengeConfig: null,
  pastChallenges: [],
  challengeFormOptions: null,
  challengeNotice: null,
  resumeChallenge: false,
};

type SliceSet = (
  partial: Partial<ChallengeState> | ((state: ChallengeState) => Partial<ChallengeState>),
) => void;
type SliceGet = () => ChallengeState & { gameid: string | null };

// Replaces the current challenge, resetting play state when it's a new one.
function applyChallengeMessage(set: SliceSet, message: ChallengeMessage) {
  set((state) => ({
    ...(state.challenge?.id !== message.challenge?.id ? PLAY_RESET : {}),
    challenge: message.challenge,
    challengeConfig: message.config,
    ...(message.challenge && message.challenge.status !== "countdown" ? { challengeCountdown: null } : {}),
  }));
}

// Challenge state from a rejoin snapshot (session-restore spec). Replaces all
// play state, so nothing from before a reconnect lingers.
export function restoreChallenge(snapshot: RejoinSnapshot): Partial<ChallengeState> {
  const challenge = snapshot.challenge ?? null;
  const play = snapshot.challengePlay ?? null;
  const progress = snapshot.username ? challenge?.progress[snapshot.username] : undefined;
  const live = challenge?.status === "countdown" || challenge?.status === "running";
  return {
    ...PLAY_RESET,
    challenge,
    challengeConfig: snapshot.challengeConfig ?? null,
    pastChallenges: snapshot.pastChallenges ?? [],
    resumeChallenge: live && progress !== undefined && !progress.out,
    ...(play && {
      challengeStartedAt: serverNow() - play.elapsedMs,
      challengeSecondsLeft: play.secondsLeft,
      alphabetScore: challenge?.game === "alphabet" ? (progress?.score ?? 0) : 0,
      mathProblem: play.mathProblem,
      colorQuestion: play.colorQuestion,
      reflexPrompt: play.reflexPrompt,
      reflexEarly: play.reflexEarly,
      reflexResult: play.reflexResult,
      answerLocked: play.lockedMs > 0,
    }),
  };
}

// Feedback for the current challenge only; anything for an old one is dropped.
function forCurrent(get: SliceGet, challengeId: string, apply: () => void) {
  if (get().challenge?.id === challengeId) apply();
}

function registerChallengeListeners(set: SliceSet, get: SliceGet) {
  socket.on("challengeUpdate", (message: ChallengeMessage) => applyChallengeMessage(set, message));
  socket.on("challengeState", (message: ChallengeMessage & { formOptions?: ChallengeFormOptions }) => {
    applyChallengeMessage(set, message);
    if (message.formOptions) set({ challengeFormOptions: message.formOptions });
  });
  socket.on("challengeComplete", (message: ChallengeMessage) => {
    applyChallengeMessage(set, message);
    set({ challengeCountdown: null, challengeSecondsLeft: null, reflexPrompt: null });
  });
  socket.on("standardChallengeStart", (message: ChallengeMessage & { endsAt: number | null }) => {
    set({
      ...PLAY_RESET,
      challenge: message.challenge,
      challengeConfig: message.config,
      challengeStartedAt: serverNow(),
    });
    const timeLimitMs = message.config?.timeLimitMs;
    if (timeLimitMs) set({ challengeSecondsLeft: Math.round(timeLimitMs / 1000) });
  });
  socket.on("standardChallengeCountdown", (p: { challengeId: string; secondsLeft: number }) =>
    forCurrent(get, p.challengeId, () => set({ challengeCountdown: p.secondsLeft })),
  );
  socket.on("standardChallengeTimer", (p: { challengeId: string; secondsLeft: number }) =>
    forCurrent(get, p.challengeId, () => set({ challengeSecondsLeft: p.secondsLeft })),
  );
  socket.on("standardChallengeEnd", () => set({ challengeSecondsLeft: null, reflexPrompt: null }));
  socket.on("pastChallengesList", (p: { challenges: Challenge[] }) => set({ pastChallenges: p.challenges }));
  socket.on("challengeRejected", (p: { message?: string }) =>
    set({ challengeNotice: p.message ?? "That didn't work." }),
  );
  registerGameListeners(set, get);
}

function registerGameListeners(set: SliceSet, get: SliceGet) {
  socket.on("alphabetProgress", (p: { challengeId: string; score: number; correct: boolean }) =>
    forCurrent(get, p.challengeId, () => set({ alphabetScore: p.score, alphabetMiss: !p.correct })),
  );
  socket.on("mathProblem", (p: { challengeId: string; text: string }) =>
    forCurrent(get, p.challengeId, () => set({ mathProblem: p.text, answerLocked: false })),
  );
  socket.on("mathAnswerFeedback", (p: { challengeId: string; correct: boolean; lockedMs: number }) =>
    forCurrent(get, p.challengeId, () =>
      set({ mathFeedback: { correct: p.correct }, answerLocked: p.lockedMs > 0 }),
    ),
  );
  socket.on("colorQuestion", (p: ColorQuestion & { challengeId: string }) =>
    forCurrent(get, p.challengeId, () =>
      set({ colorQuestion: { words: p.words }, answerLocked: false }),
    ),
  );
  socket.on(
    "colorAnswerFeedback",
    (p: { challengeId: string; correct: boolean; matches: number; lockedMs: number }) =>
      forCurrent(get, p.challengeId, () =>
        set({ colorFeedback: { correct: p.correct, matches: p.matches }, answerLocked: p.lockedMs > 0 }),
      ),
  );
  socket.on("reflexPromptUpdate", (p: ReflexPrompt & { challengeId: string }) =>
    forCurrent(get, p.challengeId, () =>
      set((state) => ({
        reflexPrompt: { round: p.round, state: p.state },
        reflexEarly: state.reflexEarly && state.reflexPrompt?.round === p.round,
      })),
    ),
  );
  socket.on("reflexEarly", (p: { challengeId: string }) =>
    forCurrent(get, p.challengeId, () => set({ reflexEarly: true })),
  );
  socket.on("reflexRoundResult", (p: ReflexRoundResult & { challengeId: string }) =>
    forCurrent(get, p.challengeId, () =>
      set({ reflexResult: { round: p.round, winner: p.winner, ms: p.ms } }),
    ),
  );
}

export function createChallengeSlice(set: SliceSet, get: SliceGet): ChallengeActions {
  registerChallengeListeners(set, get);

  const withChallenge = (event: string, extra: Record<string, unknown> = {}) => {
    const { gameid, challenge } = get();
    if (!challenge) return;
    socket.emit(event, { gameid, challengeId: challenge.id, ...extra });
  };

  return {
    activateChallenge: (draft) => {
      set({ challengeNotice: null });
      socket.emit("activateChallenge", { gameid: get().gameid, ...draft });
    },
    startChallenge: () => {
      set({ challengeNotice: null });
      withChallenge("startChallenge");
    },
    cancelChallenge: () => withChallenge("cancelChallenge"),
    endChallenge: (winner) => withChallenge("endChallenge", { winner }),
    joinChallenge: () => {
      set({ challengeNotice: null });
      withChallenge("joinChallenge");
    },
    leaveChallenge: () => withChallenge("leaveChallenge"),
    submitAlphabetLetter: (letter) => withChallenge("submitAlphabetLetter", { letter }),
    // The question goes as soon as it's answered, so a double tap can't answer
    // the next one unseen and earn a lock.
    submitMathAnswer: (answer) => {
      if (get().mathProblem === null) return;
      set({ mathProblem: null });
      withChallenge("submitMathAnswer", { answer });
    },
    submitColorAnswer: (matches) => {
      if (get().colorQuestion === null) return;
      set({ colorQuestion: null });
      withChallenge("submitColorAnswer", { answer: matches });
    },
    submitReflexPress: () => withChallenge("submitReflexPress"),
    requestChallengeState: () => socket.emit("requestChallengeState", { gameid: get().gameid }),
    requestPastChallenges: () => socket.emit("getPastChallenges", { gameid: get().gameid }),
    clearChallengeNotice: () => set({ challengeNotice: null }),
    clearResumeChallenge: () => set({ resumeChallenge: false }),
  };
}
