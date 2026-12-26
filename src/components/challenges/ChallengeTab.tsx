import { Alert, Box, Button, Paper, Stack, Typography } from "@mui/material";
import { useEffect } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { Challenge } from "../../types/game";
import { challengeOutcome, formatChallengeScore } from "../../utils/challengeText";
import { formatClock } from "../../utils/formatClock";
import AlphabetGame from "./AlphabetGame";
import AutoStartCountdown from "./AutoStartCountdown";
import ChallengeHeader from "./ChallengeHeader";
import ColorSchemeGame from "./ColorSchemeGame";
import ParticipantChips from "./ParticipantChips";
import QuickMathsGame from "./QuickMathsGame";
import ReflexGame from "./ReflexGame";

function Muted({ children }: { children: string }) {
  return (
    <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ py: 2 }}>
      {children}
    </Typography>
  );
}

function ActiveGame({ challenge, score }: { challenge: Challenge; score: number }) {
  switch (challenge.game) {
    case "alphabet":
      return <AlphabetGame />;
    case "quickMaths":
      return <QuickMathsGame score={score} />;
    case "colorScheme":
      return <ColorSchemeGame score={score} />;
    case "reflex":
      return <ReflexGame />;
    default:
      return null;
  }
}

function OpenBody({ challenge, username }: { challenge: Challenge; username: string }) {
  const join = useGameSessionStore((state) => state.joinChallenge);
  const leave = useGameSessionStore((state) => state.leaveChallenge);
  if (!challenge.participants.includes(username)) {
    return (
      <Stack spacing={1}>
        <AutoStartCountdown challenge={challenge} />
        <Button variant="contained" fullWidth onClick={join}>
          Join challenge
        </Button>
      </Stack>
    );
  }
  return (
    <Stack spacing={1} alignItems="center">
      <AutoStartCountdown challenge={challenge} />
      <Typography variant="body2">
        {challenge.automated ? "You're in! It starts on its own." : "You're in! Waiting for the host to start."}
      </Typography>
      <Button size="small" onClick={leave}>
        Leave
      </Button>
    </Stack>
  );
}

function PlayBody({ challenge, username }: { challenge: Challenge; username: string }) {
  const countdown = useGameSessionStore((state) => state.challengeCountdown);
  const secondsLeft = useGameSessionStore((state) => state.challengeSecondsLeft);
  const progress = challenge.progress[username];

  if (!progress) return <Muted>A challenge is underway. Join the next one!</Muted>;
  if (progress.out) return <Muted>You&apos;re out of this one.</Muted>;
  if (challenge.status === "countdown") {
    return (
      <Typography variant="h2" component="p" textAlign="center" fontWeight={800} sx={{ py: 2 }}>
        {countdown ?? "…"}
      </Typography>
    );
  }
  if (challenge.status === "judging") {
    return <Muted>Waiting for the host to pick a winner…</Muted>;
  }
  return (
    <Stack spacing={1}>
      {secondsLeft !== null && (
        <Typography variant="body2" fontWeight={700} textAlign="right">
          {formatClock(secondsLeft)}
        </Typography>
      )}
      <ActiveGame challenge={challenge} score={progress.score} />
    </Stack>
  );
}

function ResultBody({ challenge, username }: { challenge: Challenge; username: string }) {
  const config = useGameSessionStore((state) => state.challengeConfig);
  const won = challenge.winners.includes(username);
  const myScore = formatChallengeScore(challenge, challenge.progress[username], config);
  return (
    <Stack spacing={0.5} alignItems="center" sx={{ py: 1 }}>
      <Typography variant="h6" fontWeight={700} color={won ? "success.main" : "text.primary"}>
        {challengeOutcome(challenge, username)}
      </Typography>
      {myScore && (
        <Typography variant="body2" color="text.secondary">
          Your result: {myScore}
        </Typography>
      )}
    </Stack>
  );
}

function ChallengeBody({ challenge, username }: { challenge: Challenge; username: string }) {
  switch (challenge.status) {
    case "open":
      return <OpenBody challenge={challenge} username={username} />;
    case "countdown":
    case "running":
    case "judging":
      return <PlayBody challenge={challenge} username={username} />;
    default:
      return <ResultBody challenge={challenge} username={username} />;
  }
}

// The player's Challenge tab (challenges spec; PlayerGameActiveChallenge.png).
export default function ChallengeTab() {
  const gameid = useGameSessionStore((state) => state.gameid);
  const username = useGameSessionStore((state) => state.username);
  const challenge = useGameSessionStore((state) => state.challenge);
  const notice = useGameSessionStore((state) => state.challengeNotice);
  const requestChallengeState = useGameSessionStore((state) => state.requestChallengeState);

  useEffect(() => {
    if (gameid) requestChallengeState();
  }, [gameid, requestChallengeState]);

  return (
    <Stack spacing={2} sx={{ textAlign: "left" }}>
      <Box>
        <Typography variant="h6" component="h2" fontWeight={700}>
          Challenges
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Join challenges activated by the host for exclusive rewards.
        </Typography>
      </Box>
      {notice && <Alert severity="warning">{notice}</Alert>}
      {!challenge || !username ? (
        <Muted>No challenge right now. The host will start one soon!</Muted>
      ) : (
        <Paper component="article" aria-label={challenge.name} variant="outlined" sx={{ borderRadius: 3, p: 2 }}>
          <Stack spacing={2}>
            <ChallengeHeader challenge={challenge} />
            <ChallengeBody challenge={challenge} username={username} />
            <ParticipantChips challenge={challenge} />
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
