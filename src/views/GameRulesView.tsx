import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Avatar,
  Box,
  Button,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { GameType } from "../types/game";
import { getGameTypeName } from "../utils/getGameTypeName";

const RULES = [
  "Buy ingredients and tools from the Store to complete your recipe.",
  "Earn points for every ingredient and tool you use correctly.",
  "Purchase buffs to help yourself, or debuffs to sabotage other players.",
  "The player with the most points when time runs out wins.",
];

const GAME_TYPE_VERB: Record<GameType, string> = {
  baking: "bake",
  mixing: "mix",
  design: "decorate",
};

// Generic, non-revealing description of what's being made — never the
// specific recipe/shape name, which stays hidden until unlocked in-game.
const GAME_TYPE_DESCRIPTION: Record<GameType, string> = {
  baking: "You'll be baking a dessert!",
  mixing: "You'll be mixing a cocktail!",
  design: "You'll be decorating cookies!",
};

// Generic category art (not the specific dish/shape) — placeholder until
// real photography is available, same convention as recipe-images.
const GAME_TYPE_IMAGE: Record<GameType, string> = {
  baking: "/challenge-images/dessert.svg",
  mixing: "/challenge-images/cocktail.svg",
  design: "/challenge-images/cookies.svg",
};

// Nobody — host included — gets to see what's actually being made here;
// that stays hidden until unlocked in-game (Recipe/Designs/Store tabs).
// This renders the "mystery" placeholder: the challenge (game type) name,
// a generic description, and one "?" per item being made (multiple for
// Design Game).
function ChallengeReveal({ gameType, count }: { gameType: GameType | null; count: number }) {
  const challengeName = getGameTypeName(gameType);

  return (
    <Stack spacing={1.5} alignItems="center">
      <Typography variant="h5" fontWeight={700} color="primary">
        {challengeName}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {gameType ? GAME_TYPE_DESCRIPTION[gameType] : ""}
      </Typography>
      {gameType && (
        <Box
          component="img"
          src={GAME_TYPE_IMAGE[gameType]}
          alt={GAME_TYPE_DESCRIPTION[gameType]}
          sx={{ width: 160, borderRadius: 2, display: "block" }}
        />
      )}
      <Stack direction="row" spacing={1} flexWrap="wrap" justifyContent="center">
        {Array.from({ length: Math.max(count, 1) }).map((_, index) => (
          <Box
            key={index}
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              border: 2,
              borderColor: "primary.main",
              bgcolor: "action.selected",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Typography variant="h5" color="primary" fontWeight={700}>
              ?
            </Typography>
          </Box>
        ))}
      </Stack>
    </Stack>
  );
}

export default function GameRulesView() {
  const navigate = useNavigate();
  const role = useGameSessionStore((state) => state.role);
  const username = useGameSessionStore((state) => state.username);
  const gameType = useGameSessionStore((state) => state.gameType);
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);
  const players = useGameSessionStore((state) => state.players);
  const rulesStep = useGameSessionStore((state) => state.rulesStep);
  const gameLive = useGameSessionStore((state) => state.gameLive);
  const advanceToRules = useGameSessionStore((state) => state.advanceToRules);
  const advanceToCountdown = useGameSessionStore(
    (state) => state.advanceToCountdown,
  );

  const isHost = role === "host";

  useEffect(() => {
    if (gameLive) navigate("/game/play");
  }, [gameLive, navigate]);

  const [count, setCount] = useState(3);
  useEffect(() => {
    if (rulesStep !== "countdown") {
      setCount(3);
      return;
    }
    const interval = setInterval(() => {
      setCount((current) => (current > 1 ? current - 1 : current));
    }, 1000);
    return () => clearInterval(interval);
  }, [rulesStep]);

  return (
    <Stack
      spacing={3}
      alignItems="center"
      sx={{ py: 6, px: 2, width: "100%", maxWidth: 480, mx: "auto", textAlign: "center" }}
    >
      {rulesStep === "intro" && (
        <>
          <Typography variant="overline" color="text.secondary">
            Today you will {gameType ? GAME_TYPE_VERB[gameType] : ""}
          </Typography>
          <ChallengeReveal gameType={gameType} count={selectedRecipe.length} />
          {isHost ? (
            <Button variant="contained" size="large" onClick={advanceToRules}>
              Next: Rules
            </Button>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Waiting for the host to continue...
            </Typography>
          )}
        </>
      )}

      {rulesStep === "rules" && (
        <>
          <Typography variant="h5" component="h1" fontWeight={700} color="primary">
            How to play
          </Typography>
          <List sx={{ width: "100%" }}>
            {RULES.map((rule) => (
              <ListItem key={rule}>
                <ListItemText primary={rule} />
              </ListItem>
            ))}
          </List>
          {isHost ? (
            <Button variant="contained" size="large" onClick={advanceToCountdown}>
              Next: Start
            </Button>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Waiting for the host to continue...
            </Typography>
          )}
        </>
      )}

      {rulesStep === "countdown" && (
        <>
          <ChallengeReveal gameType={gameType} count={selectedRecipe.length} />
          {!isHost && (
            <Typography variant="body1" color="text.secondary">
              Get ready, {username}!
            </Typography>
          )}

          <Box
            sx={{
              width: 120,
              height: 120,
              borderRadius: "50%",
              bgcolor: "action.selected",
              border: 2,
              borderColor: "primary.main",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Typography variant="h2" color="primary" fontWeight={700}>
              {count}
            </Typography>
          </Box>

          {isHost && (
            <Stack direction="row" spacing={1}>
              {players.map((player) => (
                <Avatar key={player} sx={{ width: 32, height: 32 }}>
                  {player.charAt(0).toUpperCase()}
                </Avatar>
              ))}
            </Stack>
          )}
        </>
      )}
    </Stack>
  );
}
