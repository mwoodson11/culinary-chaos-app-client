import { MenuItem, TextField } from "@mui/material";
import { HOST_GRANTABLE_BUFFS, HOST_GRANTABLE_DEBUFFS } from "../../data/buffsDebuffs";
import type { RewardDraft, RewardKind } from "../../utils/rewardDraft";

interface RewardPickerProps {
  value: RewardDraft;
  onChange: (patch: Partial<RewardDraft>) => void;
  size?: "small" | "medium";
  // Prefix for the field labels, so several pickers on one form stay distinct.
  labelPrefix?: string;
}

// Reward type plus its amount/buff/debuff: shared by the host's challenge
// form and the automated-challenge schedule rows.
export default function RewardPicker({ value, onChange, size = "medium", labelPrefix = "" }: RewardPickerProps) {
  const isBuff = value.kind === "buff";
  const choices = isBuff ? HOST_GRANTABLE_BUFFS : HOST_GRANTABLE_DEBUFFS;
  return (
    <>
      <TextField
        select
        size={size}
        label={`${labelPrefix}Reward type`}
        value={value.kind}
        onChange={(event) => onChange({ kind: event.target.value as RewardKind })}
      >
        <MenuItem value="points">Points</MenuItem>
        <MenuItem value="buff">Buff (winner)</MenuItem>
        <MenuItem value="debuff">Debuff (everyone else)</MenuItem>
      </TextField>
      {value.kind === "points" ? (
        <TextField
          size={size}
          label={`${labelPrefix}Points amount`}
          value={value.points}
          onChange={(event) => onChange({ points: event.target.value.replace(/[^0-9]/g, "") })}
          slotProps={{ htmlInput: { inputMode: "numeric" } }}
        />
      ) : (
        <TextField
          select
          size={size}
          label={`${labelPrefix}${isBuff ? "Buff for the winner" : "Debuff for everyone else"}`}
          value={isBuff ? value.buffId : value.debuffId}
          onChange={(event) => onChange(isBuff ? { buffId: event.target.value } : { debuffId: event.target.value })}
        >
          {choices.map((choice) => (
            <MenuItem key={choice.id} value={choice.id}>
              {choice.name}
            </MenuItem>
          ))}
        </TextField>
      )}
    </>
  );
}
