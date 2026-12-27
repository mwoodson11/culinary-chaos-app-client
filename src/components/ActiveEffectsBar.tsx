import VerifiedUserIcon from "@mui/icons-material/VerifiedUser";
import { Chip, Stack } from "@mui/material";
import { getBuffDebuffDefinition } from "../data/buffsDebuffs";
import { useNow } from "../hooks/useNow";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { ActiveEffect } from "../types/game";
import { formatRemaining } from "../utils/formatDuration";

const OVERLAY_DEBUFF_IDS = ["freeze", "dirty-hands"];

function isActive(effect: ActiveEffect, now: number): boolean {
  return effect.expiresAt === null || effect.expiresAt > now;
}

function effectLabel(effect: ActiveEffect, now: number): string {
  return effect.expiresAt !== null
    ? `${effect.item.name} · ${formatRemaining(effect.expiresAt, now)}`
    : `${effect.item.name} ready`;
}

export default function ActiveEffectsBar() {
  const activeBuffs = useGameSessionStore((state) => state.activeBuffs);
  const activeDebuffs = useGameSessionStore((state) => state.activeDebuffs);
  const protectedUntil = useGameSessionStore((state) => state.protectedUntil);
  const effectsLocked = useGameSessionStore((state) => state.effectsLocked);
  const now = useNow();

  const buffEffects = Object.values(activeBuffs).filter((effect) => isActive(effect, now));
  // These have their own full-screen overlays, so they're excluded here to
  // avoid a redundant chip sitting underneath.
  const debuffEffects = Object.values(activeDebuffs).filter(
    (effect) => !OVERLAY_DEBUFF_IDS.includes(effect.item.id) && isActive(effect, now),
  );

  // Nobody can use a debuff in the final minutes, so there's nothing to be safe from.
  const isSafe = protectedUntil !== null && protectedUntil > now && !effectsLocked;

  if (buffEffects.length === 0 && debuffEffects.length === 0 && !isSafe) return null;

  return (
    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ px: 2, pt: 1 }}>
      {isSafe && (
        <Chip
          size="small"
          color="success"
          variant="outlined"
          icon={<VerifiedUserIcon fontSize="small" />}
          label={`Safe from debuffs · ${formatRemaining(protectedUntil, now)}`}
        />
      )}
      {buffEffects.map((effect) => {
        const Icon = getBuffDebuffDefinition(effect.item.id)?.icon;
        return (
          <Chip
            key={effect.item.id}
            size="small"
            color="warning"
            icon={Icon ? <Icon fontSize="small" /> : undefined}
            label={effectLabel(effect, now)}
          />
        );
      })}
      {debuffEffects.map((effect) => {
        const Icon = getBuffDebuffDefinition(effect.item.id)?.icon;
        return (
          <Chip
            key={effect.item.id}
            size="small"
            color="error"
            icon={Icon ? <Icon fontSize="small" /> : undefined}
            label={effectLabel(effect, now)}
          />
        );
      })}
    </Stack>
  );
}
