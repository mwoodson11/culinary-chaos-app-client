import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  IconButton,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import type { ReactNode } from "react";
import type { StoreItem } from "../../types/game";
import { isValidStorePrice } from "../../utils/effectiveStoreItem";
import {
  MAX_CUSTOM_DESCRIPTION,
  MAX_CUSTOM_ITEMS,
  MAX_CUSTOM_NAME,
  isCustomNameValid,
  isCustomStockValid,
  itemDraftFor,
  newCustomItem,
  type CustomItemDraft,
  type ItemDraft,
  type StoreDraft,
} from "./storeDraft";

interface SectionProps {
  draft: StoreDraft;
  onChange: (draft: StoreDraft) => void;
  ingredients: StoreItem[];
  tools: StoreItem[];
  buffs: StoreItem[];
  debuffs: StoreItem[];
}

function Group({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <Accordion variant="outlined" disableGutters sx={{ borderRadius: 2, "&:before": { display: "none" } }}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography sx={{ flex: 1 }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mr: 1 }}>
          {count} {count === 1 ? "item" : "items"}
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Stack spacing={1}>{children}</Stack>
      </AccordionDetails>
    </Accordion>
  );
}

interface BuiltInRowProps {
  item: StoreItem;
  value: ItemDraft;
  onChange: (value: ItemDraft) => void;
  // Buffs and debuffs can only be turned on or off.
  fixedPrice?: boolean;
}

function BuiltInRow({ item, value, onChange, fixedPrice = false }: BuiltInRowProps) {
  const invalid = !isValidStorePrice(value.price);
  return (
    <Stack direction="row" alignItems="center" spacing={1}>
      <Switch
        checked={value.enabled}
        onChange={(event) => onChange({ ...value, enabled: event.target.checked })}
        slotProps={{ input: { "aria-label": `${item.name} available` } }}
      />
      <Typography sx={{ flex: 1, minWidth: 0 }} noWrap color={value.enabled ? "text.primary" : "text.secondary"}>
        {item.name}
      </Typography>
      {fixedPrice ? (
        <Typography>{item.price}</Typography>
      ) : (
        <TextField
          size="small"
          value={value.price}
          onChange={(event) => onChange({ ...value, price: event.target.value.replace(/[^0-9.-]/g, "") })}
          error={invalid}
          slotProps={{ htmlInput: { inputMode: "numeric", "aria-label": `${item.name} price` } }}
          sx={{ width: 96 }}
        />
      )}
      <Typography variant="body2" color="text.secondary">
        pts
      </Typography>
    </Stack>
  );
}

function CustomItemRow({
  item,
  index,
  onChange,
  onRemove,
}: {
  item: CustomItemDraft;
  index: number;
  onChange: (patch: Partial<CustomItemDraft>) => void;
  onRemove: () => void;
}) {
  const label = `Custom item ${index + 1}: `;
  const nameTouched = item.name !== "";
  return (
    <Paper variant="outlined" component="section" aria-label={`Custom item ${index + 1}`} sx={{ p: 1.5, borderRadius: 2 }}>
      <Stack spacing={1.25}>
        <Stack direction="row" spacing={1} alignItems="center">
          <TextField
            size="small"
            label={`${label}Name`}
            value={item.name}
            onChange={(event) => onChange({ name: event.target.value })}
            error={nameTouched && !isCustomNameValid(item.name)}
            slotProps={{ htmlInput: { maxLength: MAX_CUSTOM_NAME } }}
            sx={{ flex: 1 }}
          />
          <Switch
            checked={item.enabled}
            onChange={(event) => onChange({ enabled: event.target.checked })}
            slotProps={{ input: { "aria-label": `${label}available` } }}
          />
          <IconButton aria-label={`Remove custom item ${index + 1}`} onClick={onRemove}>
            <DeleteOutlineIcon />
          </IconButton>
        </Stack>
        <TextField
          size="small"
          label={`${label}What the holder gets`}
          placeholder="Taste another team's batter"
          value={item.description}
          onChange={(event) => onChange({ description: event.target.value })}
          slotProps={{ htmlInput: { maxLength: MAX_CUSTOM_DESCRIPTION } }}
        />
        <Stack direction="row" spacing={1}>
          <TextField
            size="small"
            label={`${label}Price`}
            value={item.price}
            onChange={(event) => onChange({ price: event.target.value.replace(/[^0-9.-]/g, "") })}
            error={!isValidStorePrice(item.price)}
            slotProps={{ htmlInput: { inputMode: "numeric" } }}
            sx={{ flex: 1 }}
          />
          <TextField
            size="small"
            label={`${label}Quantity`}
            value={item.stock}
            onChange={(event) => onChange({ stock: event.target.value.replace(/[^0-9.-]/g, "") })}
            error={!isCustomStockValid(item.stock)}
            helperText={!isCustomStockValid(item.stock) ? "1 to 99" : undefined}
            slotProps={{ htmlInput: { inputMode: "numeric" } }}
            sx={{ flex: 1 }}
          />
          <TextField
            size="small"
            label={`${label}Limit per player`}
            value={item.limit}
            onChange={(event) => onChange({ limit: event.target.value.replace(/[^0-9.-]/g, "") })}
            error={!isCustomStockValid(item.limit)}
            helperText={!isCustomStockValid(item.limit) ? "1 to 99" : undefined}
            slotProps={{ htmlInput: { inputMode: "numeric" } }}
            sx={{ flex: 1 }}
          />
        </Stack>
      </Stack>
    </Paper>
  );
}

// "Store items" in the Game settings dialog (HostLobbyEditRules1/2.png):
// built-in ingredients and tools (on/off, price), buffs and debuffs (on/off), and the host's custom items.
export default function StoreItemsSection({ draft, onChange, ingredients, tools, buffs, debuffs }: SectionProps) {
  const setItem = (id: string, value: ItemDraft) => onChange({ ...draft, items: { ...draft.items, [id]: value } });
  const setCustom = (key: number, patch: Partial<CustomItemDraft>) =>
    onChange({ ...draft, custom: draft.custom.map((item) => (item.key === key ? { ...item, ...patch } : item)) });

  return (
    <Stack spacing={1.5}>
      <Box>
        <Typography variant="subtitle1" fontWeight={700}>
          Store items
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Enable/disable items and customize their costs.
        </Typography>
      </Box>
      <Group title="Ingredients" count={ingredients.length}>
        {ingredients.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            Pick a recipe to see its ingredients.
          </Typography>
        )}
        {ingredients.map((item) => (
          <BuiltInRow key={item.id} item={item} value={itemDraftFor(item, draft)} onChange={(value) => setItem(item.id, value)} />
        ))}
      </Group>
      <Group title="Tools" count={tools.length}>
        {tools.map((item) => (
          <BuiltInRow key={item.id} item={item} value={itemDraftFor(item, draft)} onChange={(value) => setItem(item.id, value)} />
        ))}
      </Group>
      {[
        { title: "Buffs", items: buffs },
        { title: "Debuffs", items: debuffs },
      ].map(({ title, items }) => (
        <Group key={title} title={title} count={items.length}>
          {items.map((item) => (
            <BuiltInRow key={item.id} item={item} value={itemDraftFor(item, draft)} onChange={(value) => setItem(item.id, value)} fixedPrice />
          ))}
        </Group>
      ))}
      <Group title="Custom Items" count={draft.custom.length}>
        <Typography variant="caption" color="text.secondary">
          In-person items: players buy and use them in the app, and you honor them in the room.
        </Typography>
        {draft.custom.map((item, index) => (
          <CustomItemRow
            key={item.key}
            item={item}
            index={index}
            onChange={(patch) => setCustom(item.key, patch)}
            onRemove={() => onChange({ ...draft, custom: draft.custom.filter((c) => c.key !== item.key) })}
          />
        ))}
        <Button
          startIcon={<AddIcon />}
          onClick={() => onChange({ ...draft, custom: [...draft.custom, newCustomItem()] })}
          disabled={draft.custom.length >= MAX_CUSTOM_ITEMS}
          sx={{ alignSelf: "flex-start" }}
        >
          Add item
        </Button>
      </Group>
    </Stack>
  );
}
