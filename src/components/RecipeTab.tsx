import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CookieIcon from "@mui/icons-material/Cookie";
import LocalBarIcon from "@mui/icons-material/LocalBar";
import LockIcon from "@mui/icons-material/Lock";
import PaletteIcon from "@mui/icons-material/Palette";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import WbSunnyIcon from "@mui/icons-material/WbSunny";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  LinearProgress,
  List,
  ListItem,
  ListItemAvatar,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import type { ReactElement } from "react";
import { DESIGN_GAME_STEPS, ICING_PRICE, ICING_TYPES } from "../data/designSteps";
import { getItemImage } from "../data/itemImages";
import { RECIPE_EQUIPMENT } from "../data/recipeEquipment";
import { RECIPE_STEPS } from "../data/recipeSteps";
import { getRecipeImage } from "../data/recipes";
import { useHagglerPrice } from "../hooks/useHagglerPrice";
import { useNow } from "../hooks/useNow";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { GameType } from "../types/game";
import { formatRecipeNames } from "../utils/formatRecipeNames";
import { formatRemaining } from "../utils/formatDuration";
import { getGameTypeName } from "../utils/getGameTypeName";
import { getRequiredIngredients } from "../utils/getRequiredIngredients";
import Price from "./Price";

const GAME_TYPE_ICON: Record<GameType, ReactElement> = {
  baking: <CookieIcon sx={{ fontSize: 56 }} color="primary" />,
  mixing: <LocalBarIcon sx={{ fontSize: 56 }} color="primary" />,
  design: <PaletteIcon sx={{ fontSize: 56 }} color="primary" />,
};

interface ChecklistItemProps {
  name: string;
  detail?: string;
  image?: string;
  done: boolean;
}

function ChecklistItem({ name, detail, image, done }: ChecklistItemProps) {
  return (
    <ListItem
      disableGutters
      sx={{
        mb: 1,
        px: 1.5,
        py: 1,
        border: 1,
        borderColor: done ? "success.main" : "divider",
        borderRadius: 2,
      }}
    >
      <ListItemIcon sx={{ minWidth: 36 }}>
        {done ? (
          <CheckCircleIcon color="success" titleAccess="Bought" />
        ) : (
          <RadioButtonUncheckedIcon color="disabled" />
        )}
      </ListItemIcon>
      {image && (
        <ListItemAvatar>
          <Avatar variant="rounded" src={image} alt="" />
        </ListItemAvatar>
      )}
      <ListItemText
        primary={name}
        secondary={detail}
        slotProps={{
          primary: {
            sx: {
              color: done ? "success.main" : "text.primary",
              textDecoration: done ? "line-through" : "none",
            },
          },
        }}
      />
    </ListItem>
  );
}

export default function RecipeTab() {
  const gameType = useGameSessionStore((state) => state.gameType);
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);
  const collectedIngredients = useGameSessionStore(
    (state) => state.unlocks.ingredients,
  );
  const inventory = useGameSessionStore((state) => state.inventory);
  const points = useGameSessionStore((state) => state.points);
  const icingUnlocked = useGameSessionStore((state) => state.unlocks.icing);
  const purchaseIcing = useGameSessionStore((state) => state.purchaseIcing);
  const solarFlare = useGameSessionStore((state) => state.activeDebuffs["solar-flare"]);
  const now = useNow();
  const icingPrice = useHagglerPrice()(ICING_PRICE);

  // Design Game shapes stay a mystery on this tab too — only the game mode
  // name shows here; the specific design is revealed in the Designs tab
  // once purchased.
  const headerText =
    gameType === "design"
      ? getGameTypeName(gameType)
      : formatRecipeNames(selectedRecipe) || "No recipe selected";
  const steps =
    gameType === "design" ? DESIGN_GAME_STEPS : RECIPE_STEPS[selectedRecipe[0]?.id ?? ""];
  const equipment = RECIPE_EQUIPMENT[selectedRecipe[0]?.id ?? ""];
  const requiredIngredients = getRequiredIngredients(
    selectedRecipe.map((recipe) => recipe.id),
  );
  const collectedCount = requiredIngredients.filter((ingredient) =>
    collectedIngredients.includes(ingredient.id),
  ).length;
  const totalCount = requiredIngredients.length;
  const isComplete = totalCount > 0 && collectedCount === totalCount;

  const solarFlareActive =
    solarFlare && (solarFlare.expiresAt === null || solarFlare.expiresAt > now);
  if (solarFlareActive) {
    return (
      <Stack spacing={2} alignItems="center" sx={{ textAlign: "center", py: 6 }}>
        <WbSunnyIcon sx={{ fontSize: 56 }} color="warning" />
        <Typography variant="h6" fontWeight={700}>
          Solar Flare!
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Your recipe is hidden
          {solarFlare.expiresAt !== null
            ? ` for ${formatRemaining(solarFlare.expiresAt, now)}.`
            : "."}
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack spacing={2} sx={{ textAlign: "left" }}>
      <Stack alignItems="center" spacing={1}>
        <Typography variant="h6" component="h2" fontWeight={700} textAlign="center">
          {headerText}
        </Typography>

        {(selectedRecipe.length === 0 || gameType === "design") &&
          gameType &&
          GAME_TYPE_ICON[gameType]}

        {selectedRecipe.length === 1 && gameType && gameType !== "design" && (
          <Box sx={{ width: "100%", maxWidth: 320 }}>
            <Box
              component="img"
              src={getRecipeImage(gameType, selectedRecipe[0].id)}
              alt={selectedRecipe[0].name}
              sx={{ width: "100%", borderRadius: 2, display: "block" }}
            />
            <Typography
              variant="caption"
              color="text.secondary"
              textAlign="center"
              sx={{ display: "block", mt: 0.5 }}
            >
              Reference image
            </Typography>
          </Box>
        )}
      </Stack>

      {isComplete && (
        <Alert severity="success" icon={false}>
          🎉 Recipe complete! All ingredients collected.
        </Alert>
      )}

      {equipment && (
        <Box>
          <Typography id="equipment-heading" variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Equipment you need
          </Typography>
          <List disablePadding aria-labelledby="equipment-heading">
            {equipment.map(({ name, toolIds }) => (
              <ChecklistItem
                key={name}
                name={name}
                image={getItemImage(toolIds[0])}
                done={inventory.some((item) => toolIds.includes(item.id))}
              />
            ))}
          </List>
        </Box>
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
            aria-label="Ingredients collected"
            value={(collectedCount / totalCount) * 100}
            color={isComplete ? "success" : "primary"}
          />
        </Box>
      )}

      <List disablePadding>
        {requiredIngredients.map((ingredient) => (
          <ChecklistItem
            key={ingredient.id}
            name={ingredient.name}
            detail={ingredient.quantity}
            image={getItemImage(ingredient.id)}
            done={collectedIngredients.includes(ingredient.id)}
          />
        ))}
      </List>

      {steps && (
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Steps
          </Typography>
          <List disablePadding>
            {steps.map((step, index) => (
              <ListItem key={step} disableGutters sx={{ alignItems: "flex-start" }}>
                <ListItemAvatar sx={{ minWidth: 36 }}>
                  <Avatar
                    sx={{ width: 24, height: 24, fontSize: 13, bgcolor: "primary.main" }}
                  >
                    {index + 1}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText primary={step} />
              </ListItem>
            ))}
          </List>
        </Box>
      )}

      {gameType === "design" && (
        <Box
          sx={{
            border: 1,
            borderColor: "divider",
            borderRadius: 2,
            p: 2,
            textAlign: "center",
          }}
        >
          {icingUnlocked ? (
            <Stack spacing={1} alignItems="center">
              <Typography variant="body2" fontWeight={700}>
                Icing recipes unlocked
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" justifyContent="center">
                {ICING_TYPES.map((type) => (
                  <Chip key={type} label={type} size="small" />
                ))}
              </Stack>
            </Stack>
          ) : (
            <Stack spacing={1.5} alignItems="center">
              <LockIcon color="disabled" />
              <Typography variant="body2" color="text.secondary">
                Unlock icing recipes to see {ICING_TYPES.join(", ")}.
              </Typography>
              <Button
                variant="contained"
                disabled={points < icingPrice}
                onClick={purchaseIcing}
              >
                Unlock icing (<Price full={ICING_PRICE} price={icingPrice} /> pts)
              </Button>
            </Stack>
          )}
        </Box>
      )}
    </Stack>
  );
}
