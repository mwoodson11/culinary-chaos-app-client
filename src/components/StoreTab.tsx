import BuildIcon from "@mui/icons-material/Build";
import KitchenIcon from "@mui/icons-material/Kitchen";
import {
  Box,
  Button,
  Card,
  CardContent,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect } from "react";
import { DEFAULT_STOCK, INGREDIENT_PRICE, getToolsForGameType } from "../data/storeItems";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { StoreItem } from "../types/game";
import { getRequiredIngredients } from "../utils/getRequiredIngredients";

function StoreItemCard({ item, stock }: { item: StoreItem; stock: number }) {
  const points = useGameSessionStore((state) => state.points);
  const collected = useGameSessionStore((state) =>
    state.unlocks.ingredients.includes(item.id),
  );
  const purchaseItem = useGameSessionStore((state) => state.purchaseItem);

  const outOfStock = stock <= 0;
  const alreadyCollected = item.category === "ingredient" && collected;
  const disabled = outOfStock || points < item.price || alreadyCollected;

  return (
    <Card
      variant="outlined"
      sx={{ minWidth: 140, flexShrink: 0, opacity: outOfStock ? 0.5 : 1 }}
    >
      <CardContent sx={{ textAlign: "center" }}>
        {item.category === "ingredient" ? (
          <KitchenIcon color="primary" />
        ) : (
          <BuildIcon color="primary" />
        )}
        <Typography variant="body2" fontWeight={700} sx={{ mt: 0.5 }}>
          {item.name}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
          {item.price} pts
        </Typography>
        <Button
          size="small"
          variant="contained"
          disabled={disabled}
          onClick={() => purchaseItem(item)}
          sx={{ mt: 1 }}
        >
          {outOfStock ? "Sold Out" : alreadyCollected ? "Owned" : "Buy"}
        </Button>
      </CardContent>
    </Card>
  );
}

function StoreSection({ title, items, storeQuantities }: {
  title: string;
  items: StoreItem[];
  storeQuantities: Record<string, number>;
}) {
  if (items.length === 0) return null;

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Stack direction="row" spacing={1.5} sx={{ overflowX: "auto", pb: 1 }}>
        {items.map((item) => (
          <StoreItemCard
            key={item.id}
            item={item}
            stock={storeQuantities[item.id] ?? DEFAULT_STOCK}
          />
        ))}
      </Stack>
    </Box>
  );
}

export default function StoreTab() {
  const gameType = useGameSessionStore((state) => state.gameType);
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);
  const points = useGameSessionStore((state) => state.points);
  const storeQuantities = useGameSessionStore((state) => state.storeQuantities);
  const requestStoreState = useGameSessionStore((state) => state.requestStoreState);

  useEffect(() => {
    requestStoreState();
  }, [requestStoreState]);

  const ingredientItems: StoreItem[] = getRequiredIngredients(
    selectedRecipe.map((recipe) => recipe.id),
  ).map((ingredient) => ({
    id: ingredient.id,
    name: ingredient.name,
    category: "ingredient",
    price: INGREDIENT_PRICE,
  }));
  const toolItems = gameType ? getToolsForGameType(gameType) : [];

  return (
    <Stack spacing={2} sx={{ textAlign: "left" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h6" component="h2" fontWeight={700}>
          Store
        </Typography>
        <Typography variant="body2" fontWeight={700} color="primary">
          💰 {points} pts
        </Typography>
      </Stack>

      <StoreSection
        title="Ingredients"
        items={ingredientItems}
        storeQuantities={storeQuantities}
      />
      <StoreSection title="Tools" items={toolItems} storeQuantities={storeQuantities} />
    </Stack>
  );
}
