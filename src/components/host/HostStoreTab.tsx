import BuildIcon from "@mui/icons-material/Build";
import KitchenIcon from "@mui/icons-material/Kitchen";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import { Avatar, InputBase, Paper, Stack, Switch, Typography } from "@mui/material";
import { useState, type ReactElement } from "react";
import { BUFF_DEFINITIONS, DEBUFF_DEFINITIONS, toStoreItem } from "../../data/buffsDebuffs";
import { INGREDIENT_PRICE, getToolsForGameType } from "../../data/storeItems";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { StoreItem } from "../../types/game";
import { getEffectiveStoreItem, isValidStorePrice } from "../../utils/effectiveStoreItem";
import { getRequiredIngredients } from "../../utils/getRequiredIngredients";

// Fixed price: buffs and debuffs can only be turned on or off.
function HostStoreRow({ item, icon, fixedPrice = false }: { item: StoreItem; icon: ReactElement; fixedPrice?: boolean }) {
  const storeConfig = useGameSessionStore((state) => state.storeConfig);
  const updateStoreConfig = useGameSessionStore((state) => state.updateStoreConfig);
  const effective = getEffectiveStoreItem(item, storeConfig);
  // null = not editing; the field shows the server-confirmed price.
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? String(effective.item.price);
  const invalid = draft !== null && !isValidStorePrice(draft);

  function commit() {
    if (draft === null || !isValidStorePrice(draft)) return;
    const price = Number(draft);
    if (price !== effective.item.price) updateStoreConfig(item.id, item.name, { price });
    setDraft(null);
  }

  return (
    <Paper
      variant="outlined"
      sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2, py: 1.25, borderRadius: 3 }}
    >
      <Avatar variant="rounded" sx={{ bgcolor: "action.hover", color: "text.secondary" }}>
        {icon}
      </Avatar>
      <Typography sx={{ flex: 1, minWidth: 0 }} noWrap>
        {item.name}
      </Typography>
      <Stack direction="row" alignItems="center" spacing={0.5}>
        {fixedPrice ? (
          <Typography sx={{ fontFamily: "monospace", fontWeight: 700 }}>{item.price}</Typography>
        ) : (
          <InputBase
            value={value}
            onChange={(event) => setDraft(event.target.value.trim())}
            onBlur={commit}
            onKeyDown={(event) => event.key === "Enter" && commit()}
            error={invalid}
            inputProps={{
              "aria-label": `Price for ${item.name}`,
              "aria-invalid": invalid,
              inputMode: "numeric",
            }}
            sx={{
              width: 64,
              fontFamily: "monospace",
              fontWeight: 700,
              borderBottom: 2,
              borderColor: invalid ? "error.main" : "transparent",
              "& input": { textAlign: "right" },
            }}
          />
        )}
        <Typography variant="body2" color="text.secondary">
          pts
        </Typography>
      </Stack>
      <Switch
        checked={effective.enabled}
        onChange={(event) => updateStoreConfig(item.id, item.name, { enabled: event.target.checked })}
        slotProps={{ input: { "aria-label": `Enable ${item.name}` } }}
      />
    </Paper>
  );
}

function Section({ title, children }: { title: string; children: ReactElement[] }) {
  return (
    <Stack spacing={1}>
      <Typography variant="overline" color="text.secondary" fontWeight={700}>
        {title}
      </Typography>
      {children}
    </Stack>
  );
}

export default function HostStoreTab() {
  const gameType = useGameSessionStore((state) => state.gameType);
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);
  const customItems = useGameSessionStore((state) => state.customItems);

  const ingredients: StoreItem[] = getRequiredIngredients(
    selectedRecipe.map((recipe) => recipe.id),
  ).map((ingredient) => ({
    id: ingredient.id,
    name: ingredient.name,
    category: "ingredient",
    price: INGREDIENT_PRICE,
  }));
  const tools = gameType ? getToolsForGameType(gameType) : [];

  return (
    <Stack spacing={2.5} sx={{ textAlign: "left" }}>
      <div>
        <Typography variant="h6" component="h2" fontWeight={700}>
          Store management
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Enable items and adjust their point costs. Buffs and debuffs have fixed prices.
        </Typography>
      </div>
      <Section title="Ingredients">
        {ingredients.map((item) => (
          <HostStoreRow key={item.id} item={item} icon={<KitchenIcon />} />
        ))}
      </Section>
      <Section title="Tools">
        {tools.map((item) => (
          <HostStoreRow key={item.id} item={item} icon={<BuildIcon />} />
        ))}
      </Section>
      {customItems.length > 0 && (
        <Section title="Custom items">
          {customItems.map((definition) => (
            <HostStoreRow
              key={definition.id}
              item={{ id: definition.id, name: definition.name, category: "custom", price: definition.price }}
              icon={<LocalOfferIcon />}
            />
          ))}
        </Section>
      )}
      {[
        { title: "Buffs", definitions: BUFF_DEFINITIONS },
        { title: "Debuffs", definitions: DEBUFF_DEFINITIONS },
      ].map(({ title, definitions }) => (
        <Section key={title} title={title}>
          {definitions.map((definition) => (
            <HostStoreRow key={definition.id} item={toStoreItem(definition)} icon={<definition.icon />} fixedPrice />
          ))}
        </Section>
      ))}
    </Stack>
  );
}
