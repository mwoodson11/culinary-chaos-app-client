import AddIcon from "@mui/icons-material/Add";
import CancelIcon from "@mui/icons-material/Cancel";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import RemoveIcon from "@mui/icons-material/Remove";
import {
  Avatar,
  Box,
  Button,
  Chip,
  IconButton,
  InputBase,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useState, type MouseEvent } from "react";
import {
  HOST_GRANTABLE_BUFFS,
  HOST_GRANTABLE_DEBUFFS,
  getBuffDebuffDefinition,
  type BuffDebuffDefinition,
} from "../../data/buffsDebuffs";
import { useNow } from "../../hooks/useNow";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { ActiveEffect, HostPlayerStatus } from "../../types/game";

type EffectKind = "buff" | "debuff";

function parseAmount(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const amount = Number(value);
  return amount > 0 ? amount : null;
}

function activeEntries(effects: Record<string, ActiveEffect>, now: number) {
  return Object.entries(effects).filter(
    ([, effect]) => effect.expiresAt === null || effect.expiresAt > now,
  );
}

function PointsAdjuster({ username }: { username: string }) {
  const adjustPlayerPoints = useGameSessionStore((state) => state.adjustPlayerPoints);
  const [amount, setAmount] = useState("");
  const parsed = parseAmount(amount);

  return (
    <Paper variant="outlined" sx={{ display: "inline-flex", alignItems: "center", borderRadius: 2 }}>
      <IconButton
        size="small"
        aria-label={`Subtract points from ${username}`}
        disabled={parsed === null}
        onClick={() => parsed !== null && adjustPlayerPoints(username, -parsed)}
      >
        <RemoveIcon fontSize="small" />
      </IconButton>
      <InputBase
        value={amount}
        onChange={(event) => setAmount(event.target.value.trim())}
        placeholder="pts"
        inputProps={{ "aria-label": `Points amount for ${username}`, inputMode: "numeric" }}
        sx={{ width: 64, px: 1, borderLeft: 1, borderRight: 1, borderColor: "divider" }}
      />
      <IconButton
        size="small"
        aria-label={`Add points to ${username}`}
        disabled={parsed === null}
        onClick={() => parsed !== null && adjustPlayerPoints(username, parsed)}
      >
        <AddIcon fontSize="small" />
      </IconButton>
    </Paper>
  );
}

interface GrantMenuProps {
  username: string;
  kind: EffectKind;
  options: BuffDebuffDefinition[];
}

function GrantMenu({ username, kind, options }: GrantMenuProps) {
  const hostAddBuff = useGameSessionStore((state) => state.hostAddBuff);
  const hostAddDebuff = useGameSessionStore((state) => state.hostAddDebuff);
  const effectsLocked = useGameSessionStore((state) => state.effectsLocked);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const label = kind === "buff" ? "Grant buff" : "Grant debuff";

  function grant(id: string) {
    setAnchor(null);
    if (kind === "buff") hostAddBuff(username, id);
    else hostAddDebuff(username, id);
  }

  return (
    <>
      <Button
        size="small"
        variant="outlined"
        color={kind === "buff" ? "success" : "error"}
        aria-label={`${label} to ${username}`}
        disabled={effectsLocked}
        onClick={(event: MouseEvent<HTMLElement>) => setAnchor(event.currentTarget)}
      >
        {label}
      </Button>
      <Menu anchorEl={anchor} open={anchor !== null && !effectsLocked} onClose={() => setAnchor(null)}>
        {options.map((definition) => (
          <MenuItem key={definition.id} onClick={() => grant(definition.id)}>
            {definition.name}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function EffectChips({ player }: { player: HostPlayerStatus }) {
  const hostRemoveBuff = useGameSessionStore((state) => state.hostRemoveBuff);
  const hostRemoveDebuff = useGameSessionStore((state) => state.hostRemoveDebuff);
  const now = useNow();

  const chips = [
    ...activeEntries(player.activeBuffs, now).map(([id, effect]) => ({ id, effect, kind: "buff" as const })),
    ...activeEntries(player.activeDebuffs, now).map(([id, effect]) => ({ id, effect, kind: "debuff" as const })),
  ];

  return (
    <>
      {chips.map(({ id, effect, kind }) => {
        const definition = getBuffDebuffDefinition(id);
        const Icon = definition?.icon;
        const name = definition?.name ?? effect.item.name;
        return (
          <Chip
            key={`${kind}-${id}`}
            size="small"
            variant="outlined"
            color={kind === "buff" ? "success" : "error"}
            icon={Icon ? <Icon fontSize="small" /> : undefined}
            label={name}
            onDelete={() =>
              kind === "buff" ? hostRemoveBuff(player.username, id) : hostRemoveDebuff(player.username, id)
            }
            deleteIcon={<CancelIcon aria-label={`Remove ${name} from ${player.username}`} />}
          />
        );
      })}
    </>
  );
}

export default function PlayerStatusRow({ player }: { player: HostPlayerStatus }) {
  return (
    <Paper variant="outlined" sx={{ borderRadius: 3, p: 2.5, textAlign: "left" }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Avatar sx={{ bgcolor: "action.hover", color: "text.primary", fontWeight: 700 }}>
            {player.username.charAt(0).toUpperCase()}
          </Avatar>
          <Typography variant="subtitle1" fontWeight={700}>
            {player.username}
          </Typography>
          {player.isConnected === false && (
            <Chip size="small" variant="outlined" label="Offline" />
          )}
        </Stack>
        <Typography variant="subtitle1" fontWeight={700} sx={{ fontFamily: "monospace" }}>
          {player.points.toLocaleString()}{" "}
          <Box component="span" sx={{ color: "text.secondary", fontWeight: 400 }}>
            pts
          </Box>
        </Typography>
      </Stack>
      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" alignItems="center" sx={{ mt: 2 }}>
        <PointsAdjuster username={player.username} />
        <EffectChips player={player} />
        {player.customItems?.map((held) => (
          <Chip
            key={`custom-${held.id}`}
            size="small"
            variant="outlined"
            color="primary"
            icon={<LocalOfferIcon fontSize="small" />}
            label={`${held.name} ×${held.count}`}
          />
        ))}
      </Stack>
      <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ mt: 2 }}>
        <GrantMenu username={player.username} kind="buff" options={HOST_GRANTABLE_BUFFS} />
        <GrantMenu username={player.username} kind="debuff" options={HOST_GRANTABLE_DEBUFFS} />
      </Stack>
    </Paper>
  );
}
