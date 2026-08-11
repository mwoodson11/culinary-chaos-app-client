import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { DESIGN_PRICE, ICING_PRICE } from "../data/designSteps";
import { RECIPE_OPTIONS, RECIPE_SELECTION_LIMIT } from "../data/recipes";
import { DEFAULT_STOCK, INGREDIENT_PRICE, getToolsForGameType } from "../data/storeItems";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { GameType, PlayerUnlocks, Role, RulesStep, StoreItem } from "../types/game";
import { getRequiredIngredients } from "../utils/getRequiredIngredients";

// DEV-ONLY screen. Lets you jump straight to any game screen with mock data
// instead of running a full host + 2-player session end to end. Safe to
// delete once the game is feature-complete: this file, the "/dev" route in
// App.tsx, and the link on HomeView.tsx are the only three places it touches.

const MOCK_PLAYERS = ["Alex", "Sam", "Jordan"];
const MOCK_USERNAME = "Alex";

type Progress = "empty" | "partial" | "full";

function buildMockState(gameType: GameType, role: Role, progress: Progress) {
  const recipeLimit = RECIPE_SELECTION_LIMIT[gameType];
  const selectedRecipe = RECIPE_OPTIONS[gameType]
    .slice(0, recipeLimit)
    .map((option) => ({ id: option.id, name: option.name }));

  const requiredIngredients = getRequiredIngredients(selectedRecipe.map((r) => r.id));
  const tools = getToolsForGameType(gameType);

  const collectedCount =
    progress === "full"
      ? requiredIngredients.length
      : progress === "partial"
        ? Math.ceil(requiredIngredients.length / 2)
        : 0;
  const collectedIngredients = requiredIngredients.slice(0, collectedCount).map((i) => i.id);

  const ownedTools =
    progress === "full" ? tools : progress === "partial" ? tools.slice(0, 1) : [];

  const inventory: StoreItem[] = [
    ...requiredIngredients
      .filter((i) => collectedIngredients.includes(i.id))
      .map((i): StoreItem => ({
        id: i.id,
        name: i.name,
        category: "ingredient",
        price: INGREDIENT_PRICE,
      })),
    ...ownedTools,
  ];

  const unlockedDesigns =
    gameType === "design"
      ? progress === "full"
        ? selectedRecipe.map((r) => r.id)
        : progress === "partial"
          ? selectedRecipe.slice(0, 1).map((r) => r.id)
          : []
      : [];

  const unlocks: PlayerUnlocks = {
    ingredients: collectedIngredients,
    designs: unlockedDesigns,
    icing: gameType === "design" && progress === "full",
  };

  const startingPoints = 100;
  const spent =
    collectedIngredients.length * INGREDIENT_PRICE +
    ownedTools.reduce((sum, tool) => sum + tool.price, 0) +
    unlockedDesigns.length * DESIGN_PRICE +
    (unlocks.icing ? ICING_PRICE : 0);
  const points = Math.max(startingPoints - spent, 0);

  const storeQuantities: Record<string, number> = {};
  for (const ingredient of requiredIngredients) {
    storeQuantities[ingredient.id] =
      DEFAULT_STOCK - (collectedIngredients.includes(ingredient.id) ? 1 : 0);
  }
  for (const tool of tools) {
    storeQuantities[tool.id] =
      DEFAULT_STOCK - (ownedTools.some((t) => t.id === tool.id) ? 1 : 0);
  }

  return {
    gameid: "PREV",
    gameType,
    username: role === "player" ? MOCK_USERNAME : null,
    role,
    players: MOCK_PLAYERS,
    selectedRecipe,
    gameSettings: { gameTimeMinutes: 20, startingPoints },
    points,
    playerPoints: Object.fromEntries(
      MOCK_PLAYERS.map((player, index) => [player, startingPoints - index * 10]),
    ),
    timerState: { timeRemaining: 11 * 60 + 24, isRunning: true },
    unlocks,
    inventory,
    storeQuantities,
  };
}

export default function DevPreviewView() {
  const navigate = useNavigate();
  const [gameType, setGameType] = useState<GameType>("baking");
  const [role, setRole] = useState<Role>("player");
  const [progress, setProgress] = useState<Progress>("partial");

  const applyAndGo = (
    path: string,
    opts?: { rulesStep?: RulesStep; forLobby?: boolean },
  ) => {
    const mock = buildMockState(gameType, role, progress);
    useGameSessionStore.setState({
      ...mock,
      gameStarted: !opts?.forLobby,
      gameLive: !opts?.rulesStep,
      ...(opts?.rulesStep ? { rulesStep: opts.rulesStep } : {}),
    });
    navigate(path);
  };

  return (
    <Stack spacing={3} sx={{ py: 6, px: 2, width: "100%", maxWidth: 480, mx: "auto" }}>
      <Box>
        <Typography variant="h5" fontWeight={700} color="primary">
          Dev screen preview
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Jumps straight to a screen with mock data — no server round trip
          needed. Dev-only; removed before release.
        </Typography>
      </Box>

      <Card variant="outlined">
        <CardContent>
          <Stack spacing={2}>
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Game type
              </Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                value={gameType}
                onChange={(_event, value: GameType | null) => value && setGameType(value)}
              >
                <ToggleButton value="baking">Baking</ToggleButton>
                <ToggleButton value="mixing">Mixing</ToggleButton>
                <ToggleButton value="design">Design</ToggleButton>
              </ToggleButtonGroup>
            </Box>

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Viewing as
              </Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                value={role}
                onChange={(_event, value: Role | null) => value && setRole(value)}
              >
                <ToggleButton value="host">Host</ToggleButton>
                <ToggleButton value="player">Player</ToggleButton>
              </ToggleButtonGroup>
            </Box>

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Progress
              </Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                value={progress}
                onChange={(_event, value: Progress | null) => value && setProgress(value)}
              >
                <ToggleButton value="empty">Fresh</ToggleButton>
                <ToggleButton value="partial">Partial</ToggleButton>
                <ToggleButton value="full">Complete</ToggleButton>
              </ToggleButtonGroup>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Divider>Lobby &amp; rules</Divider>
      <Stack spacing={1}>
        <Button variant="outlined" onClick={() => applyAndGo("/lobby", { forLobby: true })}>
          Lobby
        </Button>
        <Button
          variant="outlined"
          onClick={() => applyAndGo("/game/rules", { rulesStep: "intro" })}
        >
          Rules — Intro
        </Button>
        <Button
          variant="outlined"
          onClick={() => applyAndGo("/game/rules", { rulesStep: "rules" })}
        >
          Rules — How to play
        </Button>
        <Button
          variant="outlined"
          onClick={() => applyAndGo("/game/rules", { rulesStep: "countdown" })}
        >
          Rules — Countdown
        </Button>
      </Stack>

      <Divider>Gameplay</Divider>
      <Button variant="contained" size="large" onClick={() => applyAndGo("/game/play")}>
        Game Play ({role === "host" ? "host dashboard" : "player tabs"})
      </Button>
    </Stack>
  );
}
