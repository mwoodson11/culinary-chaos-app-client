import BuildIcon from "@mui/icons-material/Build";
import KitchenIcon from "@mui/icons-material/Kitchen";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  alpha,
} from "@mui/material";
import { useEffect, useState, type ComponentType, type ReactElement } from "react";
import { BUFF_DEFINITIONS, DEBUFF_DEFINITIONS, EFFECTS_OFF_TEXT, debuffsOpenText, toStoreItem } from "../data/buffsDebuffs";
import { getItemImage } from "../data/itemImages";
import { BOWL_IDS, INGREDIENT_PRICE, getToolsForGameType } from "../data/storeItems";
import { useHagglerPrice } from "../hooks/useHagglerPrice";
import { useNow } from "../hooks/useNow";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { StoreItem, StoreItemCategory } from "../types/game";
import { getEffectiveStoreItem } from "../utils/effectiveStoreItem";
import { formatRemaining } from "../utils/formatDuration";
import { getRequiredIngredients } from "../utils/getRequiredIngredients";
import Price from "./Price";

const CATEGORY_TABS: { value: StoreItemCategory; label: string }[] = [
  { value: "ingredient", label: "Ingredients" },
  { value: "tool", label: "Tools" },
  { value: "buff", label: "Buffs" },
  { value: "debuff", label: "Debuffs" },
  // Shown only when the host defined custom items (custom-items spec).
  { value: "custom", label: "Custom" },
];

const isEffect = (category: StoreItemCategory) => category === "buff" || category === "debuff";

interface ListEntry {
  item: StoreItem;
  // Custom items only: the most one player can buy.
  limit?: number;
  icon: ReactElement;
  description?: string;
  durationLabel?: string | null;
}

function categoryAccent(category: StoreItemCategory): "primary" | "warning" | "error" {
  if (category === "buff") return "warning";
  if (category === "debuff") return "error";
  return "primary";
}

interface StoreListCardProps {
  entry: ListEntry;
  stock: number;
  // false when the host has disabled this item, or effects are off.
  enabled: boolean;
}

// Why this player can't buy (another of) this item, or null.
function useOwnedLabel(item: StoreItem, limit: number | undefined): string | null {
  const unlocks = useGameSessionStore((state) => state.unlocks);
  const inventory = useGameSessionStore((state) => state.inventory);
  if (item.category === "ingredient") return unlocks.ingredients.includes(item.id) ? "Owned" : null;
  if (item.category === "tool") {
    const owns = (id: string) => inventory.some((owned) => owned.id === id);
    if (owns(item.id)) return "Owned";
    return BOWL_IDS.includes(item.id) && BOWL_IDS.some(owns) ? "One per player" : null;
  }
  if (limit === undefined) return null;
  return (unlocks.custom?.[item.id] ?? 0) >= limit ? "Limit reached" : null;
}

function buyButtonLabel(enabled: boolean, outOfStock: boolean, ownedLabel: string | null): string {
  if (ownedLabel) return ownedLabel;
  if (!enabled) return "Unavailable";
  return outOfStock ? "Sold Out" : "Buy";
}

function StoreListCard({ entry, stock, enabled }: StoreListCardProps) {
  const { item, icon, description, durationLabel, limit } = entry;
  const points = useGameSessionStore((state) => state.points);
  const ownedLabel = useOwnedLabel(item, limit);
  const purchaseItem = useGameSessionStore((state) => state.purchaseItem);
  const discounted = useHagglerPrice()(item.price);
  const price = item.category === "debuff" ? item.price : discounted;

  const outOfStock = stock <= 0;
  const disabled = !enabled || outOfStock || points < price || ownedLabel !== null;
  const accent = categoryAccent(item.category);
  const image = getItemImage(item.id);

  return (
    <Card variant="outlined">
      <CardContent sx={{ display: "flex", gap: 1.5, alignItems: "flex-start" }}>
        <Avatar
          variant={image ? "rounded" : "circular"}
          src={image}
          alt=""
          sx={{
            bgcolor: (theme) => alpha(theme.palette[accent].main, 0.15),
            color: `${accent}.main`,
            // Only the icon fades, so the text stays readable.
            opacity: outOfStock || !enabled ? 0.5 : 1,
          }}
        >
          {icon}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
            <Typography variant="body1" fontWeight={700}>
              {item.name}
            </Typography>
            {isEffect(item.category) && (
              <Chip
                size="small"
                label={item.category.toUpperCase()}
                color={accent}
                sx={{ flexShrink: 0 }}
              />
            )}
          </Stack>
          {description && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {description}
              {durationLabel ? ` (${durationLabel})` : ""}
            </Typography>
          )}
          {limit !== undefined && !outOfStock && (
            <Typography
              variant="caption"
              color={stock <= 2 ? "error.main" : "text.secondary"}
              sx={{ display: "block", mt: 0.5 }}
            >
              {stock} left · {limit} per player
            </Typography>
          )}
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1.5 }}>
            <Typography variant="body2" fontWeight={700}>
              <Price full={item.price} price={price} /> pts
            </Typography>
            <Button
              size="small"
              variant="contained"
              color={accent === "primary" ? "primary" : accent}
              disabled={disabled}
              onClick={() => purchaseItem(item)}
            >
              {buyButtonLabel(enabled, outOfStock, ownedLabel)}
            </Button>
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
}

function ingredientIcon(): ReactElement {
  return <KitchenIcon />;
}

function toolIcon(): ReactElement {
  return <BuildIcon />;
}

function definitionIcon(Icon: ComponentType<{ fontSize?: "small" | "medium" | "large" }>) {
  return <Icon />;
}

export default function StoreTab() {
  const gameType = useGameSessionStore((state) => state.gameType);
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);
  const points = useGameSessionStore((state) => state.points);
  const storeQuantities = useGameSessionStore((state) => state.storeQuantities);
  const storeConfig = useGameSessionStore((state) => state.storeConfig);
  const activeDebuffs = useGameSessionStore((state) => state.activeDebuffs);
  const requestStoreState = useGameSessionStore((state) => state.requestStoreState);
  const customItems = useGameSessionStore((state) => state.customItems);
  const effectsLocked = useGameSessionStore((state) => state.effectsLocked);
  const debuffsOpenIn = useGameSessionStore((state) => state.debuffsOpenIn);
  const [category, setCategory] = useState<StoreItemCategory>("ingredient");
  const now = useNow();

  useEffect(() => {
    requestStoreState();
  }, [requestStoreState]);

  const storeClosed = activeDebuffs["store-closed"];
  const isBlocked = storeClosed && (storeClosed.expiresAt === null || storeClosed.expiresAt > now);

  const ingredientEntries: ListEntry[] = getRequiredIngredients(
    selectedRecipe.map((recipe) => recipe.id),
  ).map((ingredient) => ({
    item: { id: ingredient.id, name: ingredient.name, category: "ingredient", price: INGREDIENT_PRICE },
    icon: ingredientIcon(),
  }));
  const toolEntries: ListEntry[] = (gameType ? getToolsForGameType(gameType) : []).map((tool) => ({
    item: tool,
    icon: toolIcon(),
  }));
  const buffEntries: ListEntry[] = BUFF_DEFINITIONS.map((definition) => ({
    item: toStoreItem(definition),
    icon: definitionIcon(definition.icon),
    description: definition.description,
    durationLabel: definition.durationLabel,
  }));
  const debuffEntries: ListEntry[] = DEBUFF_DEFINITIONS.map((definition) => ({
    item: toStoreItem(definition),
    icon: definitionIcon(definition.icon),
    description: definition.description,
    durationLabel: definition.durationLabel,
  }));

  const customEntries: ListEntry[] = customItems.map((definition) => ({
    item: { id: definition.id, name: definition.name, category: "custom", price: definition.price },
    limit: definition.limit,
    icon: <LocalOfferIcon />,
    description: definition.description || undefined,
  }));

  const entriesByCategory: Record<StoreItemCategory, ListEntry[]> = {
    ingredient: ingredientEntries,
    tool: toolEntries,
    buff: buffEntries,
    debuff: debuffEntries,
    custom: customEntries,
  };
  const tabs = CATEGORY_TABS.filter((tab) => tab.value !== "custom" || customEntries.length > 0);
  // Fall back if the Custom tab was showing and its items went away.
  const visibleEntries = entriesByCategory[tabs.some((tab) => tab.value === category) ? category : "ingredient"];
  // Only custom items run out.
  const stockOf = (item: StoreItem) =>
    item.category === "custom"
      ? (storeQuantities[item.id] ?? customItems.find((c) => c.id === item.id)?.stock ?? 0)
      : Infinity;

  return (
    <Stack spacing={2} sx={{ textAlign: "left" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Box>
          <Typography variant="h6" component="h2" fontWeight={700}>
            Store
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Spend points to help yourself or hinder rivals.
          </Typography>
        </Box>
        <Typography variant="body2" fontWeight={700} color="primary">
          💰 {points} pts
        </Typography>
      </Stack>

      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        value={category}
        onChange={(_event, value: StoreItemCategory | null) => value && setCategory(value)}
      >
        {tabs.map((tab) => (
          <ToggleButton key={tab.value} value={tab.value}>
            {tab.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      {isBlocked ? (
        <Alert severity="warning">
          Store closed —{" "}
          {storeClosed.expiresAt !== null ? formatRemaining(storeClosed.expiresAt, now) : ""}{" "}
          remaining.
        </Alert>
      ) : (
        <Stack spacing={1.5}>
          {effectsLocked && isEffect(category) && <Alert severity="info">{EFFECTS_OFF_TEXT}</Alert>}
          {!effectsLocked && debuffsOpenIn > 0 && category === "debuff" && (
            <Alert severity="info">{debuffsOpenText(debuffsOpenIn)}</Alert>
          )}
          {visibleEntries.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              Nothing here yet.
            </Typography>
          )}
          {visibleEntries.map((entry) => {
            const effective = getEffectiveStoreItem(entry.item, storeConfig);
            return (
              <StoreListCard
                key={entry.item.id}
                entry={{ ...entry, item: effective.item }}
                enabled={effective.enabled && !(effectsLocked && isEffect(entry.item.category))}
                stock={stockOf(entry.item)}
              />
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
