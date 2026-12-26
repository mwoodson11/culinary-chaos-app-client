import { Button, Divider, List, ListItem, ListItemText, Paper, Stack, Typography } from "@mui/material";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { Challenge, ChallengeFormOptions } from "../../types/game";
import { formatChallengeScore } from "../../utils/challengeText";
import { formatClock } from "../../utils/formatClock";
import AutoStartCountdown from "../challenges/AutoStartCountdown";
import ChallengeHeader from "../challenges/ChallengeHeader";

function ParticipantProgressList({ challenge }: { challenge: Challenge }) {
  const config = useGameSessionStore((state) => state.challengeConfig);
  if (challenge.participants.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No one has joined yet.
      </Typography>
    );
  }
  const showScores = challenge.type === "standard" && challenge.status === "running";
  return (
    <List dense disablePadding>
      {challenge.participants.map((name) => {
        const progress = challenge.progress[name];
        const secondary = progress?.out ? "Out" : showScores ? formatChallengeScore(challenge, progress, config) : null;
        return (
          <ListItem key={name} disableGutters>
            <ListItemText primary={name} secondary={secondary} />
          </ListItem>
        );
      })}
    </List>
  );
}

function WinnerPicker({ challenge }: { challenge: Challenge }) {
  const endChallenge = useGameSessionStore((state) => state.endChallenge);
  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">Who won?</Typography>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        {challenge.participants.map((name) => (
          <Button key={name} variant="contained" onClick={() => endChallenge(name)}>
            {name}
          </Button>
        ))}
        <Button variant="outlined" onClick={() => endChallenge(null)}>
          No winner
        </Button>
      </Stack>
    </Stack>
  );
}

function PanelStatus({ challenge, options }: { challenge: Challenge; options: ChallengeFormOptions | null }) {
  const countdown = useGameSessionStore((state) => state.challengeCountdown);
  const secondsLeft = useGameSessionStore((state) => state.challengeSecondsLeft);
  const startChallenge = useGameSessionStore((state) => state.startChallenge);
  const min = options?.minParticipants[challenge.type] ?? 1;

  switch (challenge.status) {
    case "open": {
      const needed = min - challenge.participants.length;
      return (
        <Stack spacing={0.5}>
          <AutoStartCountdown challenge={challenge} />
          <Button variant="contained" size="large" disabled={needed > 0} onClick={startChallenge}>
            {challenge.automated ? "Start now" : "Start challenge"}
          </Button>
          {needed > 0 && (
            <Typography variant="caption" color="text.secondary">
              Waiting for {needed} more {needed === 1 ? "player" : "players"} to join.
            </Typography>
          )}
        </Stack>
      );
    }
    case "countdown":
      return <Typography fontWeight={700}>Starting in {countdown ?? "…"}</Typography>;
    case "running":
      return (
        <Typography fontWeight={700}>
          In progress{secondsLeft !== null ? ` · ${formatClock(secondsLeft)} left` : ""}
        </Typography>
      );
    case "judging":
      return <WinnerPicker challenge={challenge} />;
    default:
      return null;
  }
}

// The host's view of the live challenge: who's in, how they're doing, and
// the controls for its current stage.
export default function LiveChallengePanel({
  challenge,
  options,
}: {
  challenge: Challenge;
  options: ChallengeFormOptions | null;
}) {
  const cancelChallenge = useGameSessionStore((state) => state.cancelChallenge);
  return (
    <Paper variant="outlined" sx={{ borderRadius: 4, p: 2.5 }}>
      <Stack spacing={2}>
        <ChallengeHeader challenge={challenge} />
        <Divider />
        <Typography variant="subtitle2">Participants ({challenge.participants.length})</Typography>
        <ParticipantProgressList challenge={challenge} />
        <PanelStatus challenge={challenge} options={options} />
        <Button color="error" onClick={cancelChallenge}>
          Cancel challenge
        </Button>
      </Stack>
    </Paper>
  );
}
