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
import type { GameType, RecipeOption } from "../types/game";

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

function formatRecipeNames(recipe: RecipeOption[]): string {
  if (recipe.length <= 1) return recipe[0]?.name ?? "";
  const names = recipe.map((option) => option.name);
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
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
  const recipeNames = formatRecipeNames(selectedRecipe);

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
          <Typography variant="h4" fontWeight={700}>
            {recipeNames}
          </Typography>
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
          {isHost ? (
            <>
              <Typography variant="overline" color="text.secondary">
                Today you are making
              </Typography>
              <Typography variant="h5" fontWeight={700}>
                {recipeNames}
              </Typography>
            </>
          ) : (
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

          {isHost ? (
            <Stack direction="row" spacing={1}>
              {players.map((player) => (
                <Avatar key={player} sx={{ width: 32, height: 32 }}>
                  {player.charAt(0).toUpperCase()}
                </Avatar>
              ))}
            </Stack>
          ) : (
            <>
              <Typography variant="overline" color="text.secondary">
                You are making
              </Typography>
              <Typography variant="h5" fontWeight={700}>
                {recipeNames}
              </Typography>
            </>
          )}
        </>
      )}
    </Stack>
  );
}
