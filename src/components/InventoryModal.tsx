import BuildIcon from "@mui/icons-material/Build";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import CloseIcon from "@mui/icons-material/Close";
import {
  Alert,
  Avatar,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect, useState, type ReactElement, type ReactNode } from "react";
import { EFFECTS_OFF_TEXT, debuffsOpenText, getBuffDebuffDefinition } from "../data/buffsDebuffs";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { StoreItem } from "../types/game";

interface AggregatedItem {
  item: StoreItem;
  count: number;
}

function aggregate(items: StoreItem[]): AggregatedItem[] {
  const map = new Map<string, AggregatedItem>();
  for (const item of items) {
    const existing = map.get(item.id);
    if (existing) existing.count += 1;
    else map.set(item.id, { item, count: 1 });
  }
  return [...map.values()];
}

function InventoryRow({
  aggregated,
  action,
  icon,
}: {
  aggregated: AggregatedItem;
  action?: ReactNode;
  icon?: ReactElement;
}) {
  const definition = getBuffDebuffDefinition(aggregated.item.id);
  const Icon = definition?.icon;
  return (
    <ListItem
      disableGutters
      secondaryAction={action}
      sx={{ border: 1, borderColor: "divider", borderRadius: 2, mb: 1, pr: action ? 14 : 2 }}
    >
      <ListItemAvatar>
        <Avatar sx={{ bgcolor: "action.hover" }}>
          {icon ?? (Icon && <Icon fontSize="small" />)}
        </Avatar>
      </ListItemAvatar>
      <ListItemText
        primary={
          <Stack direction="row" spacing={0.75} alignItems="center">
            <Typography variant="body2" fontWeight={700} noWrap sx={{ maxWidth: 140 }}>
              {aggregated.item.name}
            </Typography>
            <Chip size="small" label={`x${aggregated.count}`} />
          </Stack>
        }
        secondary={definition?.description}
        slotProps={{ secondary: { sx: { maxWidth: 180 } } }}
      />
    </ListItem>
  );
}

interface InventoryModalProps {
  open: boolean;
  onClose: () => void;
}

export default function InventoryModal({ open, onClose }: InventoryModalProps) {
  const inventory = useGameSessionStore((state) => state.inventory);
  const players = useGameSessionStore((state) => state.players);
  const username = useGameSessionStore((state) => state.username);
  const effectsLocked = useGameSessionStore((state) => state.effectsLocked);
  const debuffsOpenIn = useGameSessionStore((state) => state.debuffsOpenIn);
  const consumeBuff = useGameSessionStore((state) => state.useItem);
  const applyDebuff = useGameSessionStore((state) => state.applyDebuff);
  const spendCustomItem = useGameSessionStore((state) => state.useCustomItem);

  const [targetMenu, setTargetMenu] = useState<{ anchorEl: HTMLElement; item: StoreItem } | null>(
    null,
  );

  const buffs = aggregate(inventory.filter((item) => item.category === "buff"));
  const debuffs = aggregate(inventory.filter((item) => item.category === "debuff"));
  const tools = aggregate(inventory.filter((item) => item.category === "tool"));
  const customItems = aggregate(inventory.filter((item) => item.category === "custom"));
  const otherPlayers = players.filter((player) => player !== username);

  const closeMenu = () => setTargetMenu(null);

  // The menu is separate from the dialog, so it has to be closed with it, and
  // when debuffs go off.
  useEffect(() => {
    if (!open || effectsLocked) setTargetMenu(null);
  }, [open, effectsLocked]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        Inventory
        <IconButton size="small" onClick={onClose} aria-label="Close">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      {/* Focusable so the keyboard can scroll it when every button is off. */}
      <DialogContent dividers tabIndex={0} role="region" aria-label="Your items">
        {effectsLocked && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {EFFECTS_OFF_TEXT}
          </Alert>
        )}
        <Typography variant="overline" color="success.main" fontWeight={700}>
          Buffs — help yourself
        </Typography>
        {buffs.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            No buffs yet.
          </Typography>
        )}
        <List disablePadding sx={{ mb: 2 }}>
          {buffs.map((aggregated) => (
            <InventoryRow
              key={aggregated.item.id}
              aggregated={aggregated}
              action={
                <Button
                  size="small"
                  variant="contained"
                  color="success"
                  disabled={effectsLocked}
                  onClick={() => consumeBuff(aggregated.item)}
                >
                  Use
                </Button>
              }
            />
          ))}
        </List>

        <Divider sx={{ mb: 2 }} />

        <Typography variant="overline" color="error.main" fontWeight={700}>
          Debuffs — hinder rivals
        </Typography>
        {!effectsLocked && debuffsOpenIn > 0 && (
          <Alert severity="info" sx={{ mb: 1 }}>
            {debuffsOpenText(debuffsOpenIn)}
          </Alert>
        )}
        {debuffs.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No debuffs yet.
          </Typography>
        )}
        <List disablePadding>
          {debuffs.map((aggregated) => (
            <InventoryRow
              key={aggregated.item.id}
              aggregated={aggregated}
              action={
                <Button
                  size="small"
                  variant="contained"
                  color="error"
                  disabled={effectsLocked || debuffsOpenIn > 0 || otherPlayers.length === 0}
                  onClick={(event) =>
                    setTargetMenu({ anchorEl: event.currentTarget, item: aggregated.item })
                  }
                >
                  Use on…
                </Button>
              }
            />
          ))}
        </List>

        <Divider sx={{ mb: 2 }} />

        <Typography variant="overline" color="text.secondary" fontWeight={700}>
          Tools
        </Typography>
        {tools.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No tools yet.
          </Typography>
        )}
        <List disablePadding>
          {tools.map((aggregated) => (
            <InventoryRow
              key={aggregated.item.id}
              aggregated={aggregated}
              icon={<BuildIcon fontSize="small" />}
            />
          ))}
        </List>

        {customItems.length > 0 && (
          <>
            <Divider sx={{ my: 2 }} />
            <Typography variant="overline" color="primary.main" fontWeight={700}>
              Custom — use, then show the host
            </Typography>
            <List disablePadding aria-label="Custom items">
              {customItems.map((aggregated) => (
                <InventoryRow
                  key={aggregated.item.id}
                  aggregated={aggregated}
                  icon={<LocalOfferIcon fontSize="small" />}
                  action={
                    <Button size="small" variant="contained" onClick={() => spendCustomItem(aggregated.item.id)}>
                      Use
                    </Button>
                  }
                />
              ))}
            </List>
          </>
        )}
      </DialogContent>

      <Menu anchorEl={targetMenu?.anchorEl} open={Boolean(targetMenu)} onClose={closeMenu}>
        {otherPlayers.map((player) => (
          <MenuItem
            key={player}
            onClick={() => {
              if (targetMenu) applyDebuff(player, targetMenu.item);
              closeMenu();
            }}
          >
            {player}
          </MenuItem>
        ))}
      </Menu>
    </Dialog>
  );
}
