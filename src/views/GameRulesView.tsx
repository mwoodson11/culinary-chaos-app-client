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
import HostAwayBanner from "../components/HostAwayBanner";
import { EFFECTS_OFF_TEXT } from "../data/buffsDebuffs";
import { getRecipeImage } from "../data/recipes";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { GameType, RecipeOption } from "../types/game";
import { assetUrl } from "../utils/assetUrl";
import { getGameTypeName } from "../utils/getGameTypeName";

const RULES = [
  "Buy ingredients and tools from the Store to complete your recipe.",
  "Earn points by playing minigames and winning challenges.",
  "Purchase buffs to help yourself, or debuffs to sabotage other players.",
  EFFECTS_OFF_TEXT,
  "The winner is decided by taste, design, and creativity.",
];

const GAME_TYPE_VERB: Record<GameType, string> = {
  baking: "bake",
  mixing: "mix",
  design: "decorate",
};

// Generic description for the Design Game mystery (and the fallback when no
// recipe is known) — never a specific shape name.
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

const REVEAL_LEAD: Record<Exclude<GameType, "design">, string> = {
  baking: "You'll be baking",
  mixing: "You'll be mixing",
};

// Single-recipe games (Baking, Mixing): the dish is revealed to everyone once
// the game starts (the names arrive with gameStart — recipe-reveal spec).
function RecipeReveal({
  gameType,
  recipe,
}: {
  gameType: Exclude<GameType, "design">;
  recipe: RecipeOption;
}) {
  return (
    <Stack spacing={1.5} alignItems="center">
      <Typography variant="h5" fontWeight={700} color="primary">
        {getGameTypeName(gameType)}
      </Typography>
      <Typography variant="h4" component="h2" fontWeight={800}>
        {recipe.name}
      </Typography>
      <Box
        component="img"
        src={getRecipeImage(gameType, recipe.id)}
        alt={recipe.name}
        sx={{ width: 160, borderRadius: 2, display: "block" }}
      />
      <Typography variant="body2" color="text.secondary">
        {REVEAL_LEAD[gameType]} {recipe.name}!
      </Typography>
    </Stack>
  );
}

// Baking/Mixing reveal their recipe here. Design Game shapes stay hidden until
// unlocked in the Designs tab, so it renders the "mystery" placeholder: the
// challenge name, a generic description, and one "?" per shape.
function ChallengeReveal({ gameType, recipes }: { gameType: GameType | null; recipes: RecipeOption[] }) {
  if (gameType && gameType !== "design" && recipes.length === 1) {
    return <RecipeReveal gameType={gameType} recipe={recipes[0]} />;
  }

  const challengeName = getGameTypeName(gameType);
  const count = recipes.length;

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
          src={assetUrl(GAME_TYPE_IMAGE[gameType])}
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
      <HostAwayBanner />
      {rulesStep === "intro" && (
        <>
          <Typography variant="overline" color="text.secondary">
            Today you will {gameType ? GAME_TYPE_VERB[gameType] : ""}
          </Typography>
          <ChallengeReveal gameType={gameType} recipes={selectedRecipe} />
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
          <ChallengeReveal gameType={gameType} recipes={selectedRecipe} />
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
