import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CookieIcon from "@mui/icons-material/Cookie";
import LocalBarIcon from "@mui/icons-material/LocalBar";
import PaletteIcon from "@mui/icons-material/Palette";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import {
  Alert,
  Box,
  ButtonBase,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import type { ReactElement } from "react";
import { RECIPE_INGREDIENTS } from "../data/recipeIngredients";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { GameType, Ingredient } from "../types/game";
import { formatRecipeNames } from "../utils/formatRecipeNames";

const GAME_TYPE_ICON: Record<GameType, ReactElement> = {
  baking: <CookieIcon sx={{ fontSize: 56 }} color="primary" />,
  mixing: <LocalBarIcon sx={{ fontSize: 56 }} color="primary" />,
  design: <PaletteIcon sx={{ fontSize: 56 }} color="primary" />,
};

function getRequiredIngredients(recipeIds: string[]): Ingredient[] {
  const byId = new Map<string, Ingredient>();
  for (const recipeId of recipeIds) {
    for (const ingredient of RECIPE_INGREDIENTS[recipeId] ?? []) {
      byId.set(ingredient.id, ingredient);
    }
  }
  return [...byId.values()];
}

export default function RecipeTab() {
  const gameType = useGameSessionStore((state) => state.gameType);
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);
  const collectedIngredients = useGameSessionStore(
    (state) => state.unlocks.ingredients,
  );
  const toggleIngredientCollected = useGameSessionStore(
    (state) => state.toggleIngredientCollected,
  );

  const recipeNames = formatRecipeNames(selectedRecipe);
  const requiredIngredients = getRequiredIngredients(
    selectedRecipe.map((recipe) => recipe.id),
  );
  const collectedCount = requiredIngredients.filter((ingredient) =>
    collectedIngredients.includes(ingredient.id),
  ).length;
  const totalCount = requiredIngredients.length;
  const isComplete = totalCount > 0 && collectedCount === totalCount;

  return (
    <Stack spacing={2} sx={{ textAlign: "left" }}>
      <Stack alignItems="center" spacing={1}>
        {gameType && GAME_TYPE_ICON[gameType]}
        <Typography variant="h6" component="h2" fontWeight={700} textAlign="center">
          {recipeNames || "No recipe selected"}
        </Typography>
      </Stack>

      {isComplete && (
        <Alert severity="success" icon={false}>
          🎉 Recipe complete! All ingredients collected.
        </Alert>
      )}

      {totalCount > 0 && (
        <Box>
          <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              Ingredients
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {collectedCount}/{totalCount} collected
            </Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={(collectedCount / totalCount) * 100}
            color={isComplete ? "success" : "primary"}
          />
        </Box>
      )}

      <List disablePadding>
        {requiredIngredients.map((ingredient) => {
          const collected = collectedIngredients.includes(ingredient.id);
          return (
            <ListItem key={ingredient.id} disableGutters disablePadding sx={{ mb: 1 }}>
              <ButtonBase
                onClick={() => toggleIngredientCollected(ingredient.id)}
                sx={{
                  width: "100%",
                  justifyContent: "flex-start",
                  px: 1.5,
                  py: 1,
                  border: 1,
                  borderColor: collected ? "success.main" : "divider",
                  borderRadius: 2,
                  overflow: "hidden",
                }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>
                  {collected ? (
                    <CheckCircleIcon color="success" />
                  ) : (
                    <RadioButtonUncheckedIcon color="disabled" />
                  )}
                </ListItemIcon>
                <ListItemText
                  primary={ingredient.name}
                  slotProps={{
                    primary: {
                      sx: {
                        color: collected ? "success.main" : "text.primary",
                        textDecoration: collected ? "line-through" : "none",
                      },
                    },
                  }}
                />
              </ButtonBase>
            </ListItem>
          );
        })}
      </List>
    </Stack>
  );
}
