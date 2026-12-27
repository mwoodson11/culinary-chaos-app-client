import PsychologyIcon from "@mui/icons-material/Psychology";
import QuizIcon from "@mui/icons-material/Quiz";
import TagIcon from "@mui/icons-material/Tag";
import TouchAppIcon from "@mui/icons-material/TouchApp";
import { Alert, Avatar, Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import { useEffect, type ReactElement } from "react";
import { useNow } from "../../hooks/useNow";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { MinigameConfig, MinigameId } from "../../types/game";
import { formatRemaining } from "../../utils/formatDuration";
import MemoryMatchGame from "./MemoryMatchGame";
import NumberGuessGame from "./NumberGuessGame";
import QuickClickGame from "./QuickClickGame";
import TriviaGame from "./TriviaGame";

interface CardInfo {
  id: MinigameId;
  icon: ReactElement;
  chip: string;
  rule: string;
  reward: string;
}

// Everything shown comes from the server's config, so the card always matches
// what the server will actually pay.
function cardInfo(config: MinigameConfig): CardInfo[] {
  const { quickClick, memoryMatch, numberGuess, trivia } = config.games;
  const seconds = (ms: number) => `${Math.round(ms / 1000)}s`;
  return [
    {
      id: "quickClick",
      icon: <TouchAppIcon />,
      chip: seconds(quickClick.durationMs),
      rule: `Click as fast as you can for ${Math.round(quickClick.durationMs / 1000)} seconds`,
      reward: `${quickClick.pointsPerClick} pt per click, rounded down to a multiple of ${quickClick.roundDownTo}`,
    },
    {
      id: "memoryMatch",
      icon: <PsychologyIcon />,
      chip: seconds(memoryMatch.durationMs),
      rule: `Match pairs of cards under ${Math.round(memoryMatch.durationMs / 1000)} seconds`,
      reward: `${memoryMatch.reward} pts`,
    },
    {
      id: "numberGuess",
      icon: <TagIcon />,
      chip: `${numberGuess.maxGuesses} tries`,
      rule: `Guess the number between ${numberGuess.min} and ${numberGuess.max}`,
      reward: `Up to ${numberGuess.firstGuessReward} pts`,
    },
    {
      id: "trivia",
      icon: <QuizIcon />,
      chip: `${trivia.secondsPerQuestion}s each`,
      rule: `Answer ${trivia.questionCount} kitchen trivia questions`,
      reward: `${trivia.pointsPerCorrect} pts per correct`,
    },
  ];
}

function ActiveGame() {
  const active = useGameSessionStore((state) => state.activeMinigame);
  const config = useGameSessionStore((state) => state.minigameConfig);
  if (!active || !config) return null;
  switch (active.game) {
    case "quickClick":
      return <QuickClickGame key={active.playId} config={config.games.quickClick} />;
    case "memoryMatch":
      return <MemoryMatchGame key={active.playId} config={config.games.memoryMatch} />;
    case "numberGuess":
      return <NumberGuessGame key={active.playId} play={active} />;
    case "trivia":
      return <TriviaGame key={active.playId} play={active} />;
  }
}

function ResultBanner() {
  const result = useGameSessionStore((state) => state.lastMinigameResult);
  const config = useGameSessionStore((state) => state.minigameConfig);
  const guesses = useGameSessionStore((state) => state.numberGuessFeedback);
  const clear = useGameSessionStore((state) => state.clearMinigameResult);
  if (!result || !config) return null;

  const name = config.games[result.game].name;
  const revealed = result.game === "numberGuess" ? guesses.at(-1)?.secret : undefined;
  return (
    <Alert severity={result.points > 0 ? "success" : "info"} onClose={clear}>
      {result.points > 0 ? `+${result.points} pts from ${name}!` : `No points from ${name} this time.`}
      {revealed !== undefined && ` The number was ${revealed}.`}
    </Alert>
  );
}

export default function MinigamesTab() {
  const gameid = useGameSessionStore((state) => state.gameid);
  const config = useGameSessionStore((state) => state.minigameConfig);
  const readyAt = useGameSessionStore((state) => state.minigameReadyAt);
  const active = useGameSessionStore((state) => state.activeMinigame);
  const notice = useGameSessionStore((state) => state.minigameNotice);
  const requestMinigameState = useGameSessionStore((state) => state.requestMinigameState);
  const startMinigame = useGameSessionStore((state) => state.startMinigame);
  const now = useNow();

  useEffect(() => {
    if (gameid) requestMinigameState();
  }, [gameid, requestMinigameState]);

  if (active) return <ActiveGame />;

  return (
    <Stack spacing={2} sx={{ textAlign: "left" }}>
      <Box>
        <Typography variant="h6" component="h2" fontWeight={700}>
          Minigames
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Play to earn points you can spend in the store.
        </Typography>
      </Box>
      {notice && <Alert severity="warning">{notice}</Alert>}
      <ResultBanner />
      {!config && (
        <Typography variant="body2" color="text.secondary">
          Loading minigames…
        </Typography>
      )}
      {config &&
        cardInfo(config).map((card) => {
          const cooldownUntil = readyAt[card.id] ?? 0;
          const coolingDown = cooldownUntil > now;
          return (
            <Paper
              key={card.id}
              component="article"
              aria-label={config.games[card.id].name}
              variant="outlined"
              sx={{ borderRadius: 3, p: 2 }}
            >
              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Avatar variant="rounded" sx={{ bgcolor: "action.hover", color: "primary.main" }}>
                  {card.icon}
                </Avatar>
                <Typography variant="subtitle1" fontWeight={700} sx={{ flex: 1 }}>
                  {config.games[card.id].name}
                </Typography>
                <Chip size="small" label={card.chip} />
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {card.rule}
              </Typography>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mt: 1.5 }}>
                <Typography variant="body2" fontWeight={600}>
                  {card.reward}
                </Typography>
                {coolingDown ? (
                  <Typography variant="body2" color="text.secondary">
                    Play again in {formatRemaining(cooldownUntil, now)}
                  </Typography>
                ) : (
                  <Button variant="contained" onClick={() => startMinigame(card.id)}>
                    Play
                  </Button>
                )}
              </Stack>
            </Paper>
          );
        })}
    </Stack>
  );
}
