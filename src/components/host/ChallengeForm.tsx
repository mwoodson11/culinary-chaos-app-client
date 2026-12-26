import { Button, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useState, type FormEvent } from "react";
import { HOST_GRANTABLE_BUFFS, HOST_GRANTABLE_DEBUFFS } from "../../data/buffsDebuffs";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { ChallengeDraft, ChallengeFormOptions, ChallengeGame, ChallengeType } from "../../types/game";

type RewardKind = "points" | "buff" | "debuff";

interface FormState {
  type: ChallengeType;
  game: ChallengeGame;
  description: string;
  name: string;
  rewardKind: RewardKind;
  points: string;
  buffId: string;
  debuffId: string;
}

function initialForm(options: ChallengeFormOptions): FormState {
  return {
    type: "standard",
    game: options.games[0]?.id ?? "alphabet",
    description: "",
    name: "",
    rewardKind: "points",
    points: String(options.defaultPointsReward),
    buffId: HOST_GRANTABLE_BUFFS[0].id,
    debuffId: HOST_GRANTABLE_DEBUFFS[0].id,
  };
}

function toDraft(form: FormState): ChallengeDraft {
  const reward =
    form.rewardKind === "points"
      ? { kind: "points" as const, amount: Number(form.points) }
      : form.rewardKind === "buff"
        ? { kind: "buff" as const, id: form.buffId }
        : { kind: "debuff" as const, id: form.debuffId };
  return {
    type: form.type,
    ...(form.type === "standard" ? { game: form.game } : { description: form.description.trim() }),
    name: form.name.trim() || undefined,
    reward,
  };
}

function isValid(form: FormState, options: ChallengeFormOptions): boolean {
  if (form.type === "inPerson" && form.description.trim() === "") return false;
  if (form.rewardKind !== "points") return true;
  const amount = Number(form.points);
  return Number.isInteger(amount) && amount >= 1 && amount <= options.maxPointsReward;
}

function RewardField({ form, update }: { form: FormState; update: (patch: Partial<FormState>) => void }) {
  if (form.rewardKind === "points") {
    return (
      <TextField
        label="Points amount"
        value={form.points}
        onChange={(event) => update({ points: event.target.value.replace(/[^0-9]/g, "") })}
        slotProps={{ htmlInput: { inputMode: "numeric" } }}
      />
    );
  }
  const isBuff = form.rewardKind === "buff";
  const choices = isBuff ? HOST_GRANTABLE_BUFFS : HOST_GRANTABLE_DEBUFFS;
  return (
    <TextField
      select
      label={isBuff ? "Buff for the winner" : "Debuff for everyone else"}
      value={isBuff ? form.buffId : form.debuffId}
      onChange={(event) => update(isBuff ? { buffId: event.target.value } : { debuffId: event.target.value })}
    >
      {choices.map((choice) => (
        <MenuItem key={choice.id} value={choice.id}>
          {choice.name}
        </MenuItem>
      ))}
    </TextField>
  );
}

// "Create new challenge" (HostGameChallenges.png). Choices and limits come
// from the server's config via formOptions.
export default function ChallengeForm({ options }: { options: ChallengeFormOptions }) {
  const activateChallenge = useGameSessionStore((state) => state.activateChallenge);
  const [form, setForm] = useState<FormState>(() => initialForm(options));
  const update = (patch: Partial<FormState>) => setForm((current) => ({ ...current, ...patch }));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (isValid(form, options)) activateChallenge(toDraft(form));
  };

  return (
    <Paper component="form" onSubmit={handleSubmit} variant="outlined" sx={{ borderRadius: 4, p: 2.5 }}>
      <Stack spacing={2}>
        <Typography variant="subtitle1" fontWeight={700}>
          Create new challenge
        </Typography>
        <TextField
          select
          label="Challenge type"
          value={form.type}
          onChange={(event) => update({ type: event.target.value as ChallengeType })}
        >
          <MenuItem value="standard">Standard Game</MenuItem>
          <MenuItem value="inPerson">In-person</MenuItem>
        </TextField>
        {form.type === "standard" ? (
          <TextField
            select
            label="Game type"
            value={form.game}
            onChange={(event) => update({ game: event.target.value as ChallengeGame })}
          >
            {options.games.map((game) => (
              <MenuItem key={game.id} value={game.id}>
                {game.name}
              </MenuItem>
            ))}
          </TextField>
        ) : (
          <TextField
            label="What do players have to do?"
            placeholder="First to pipe a perfect rosette!"
            value={form.description}
            onChange={(event) => update({ description: event.target.value })}
            slotProps={{ htmlInput: { maxLength: options.maxDescriptionLength } }}
            multiline
          />
        )}
        <TextField
          label="Challenge name"
          placeholder="Leave empty to use default name"
          value={form.name}
          onChange={(event) => update({ name: event.target.value })}
          slotProps={{ htmlInput: { maxLength: options.maxNameLength }, inputLabel: { shrink: true } }}
        />
        <TextField
          select
          label="Reward type"
          value={form.rewardKind}
          onChange={(event) => update({ rewardKind: event.target.value as RewardKind })}
        >
          <MenuItem value="points">Points</MenuItem>
          <MenuItem value="buff">Buff (winner)</MenuItem>
          <MenuItem value="debuff">Debuff (everyone else)</MenuItem>
        </TextField>
        <RewardField form={form} update={update} />
        <Stack direction="row" spacing={1.5}>
          <Button type="submit" variant="contained" size="large" sx={{ flex: 1 }} disabled={!isValid(form, options)}>
            Activate challenge
          </Button>
          <Button variant="outlined" size="large" onClick={() => setForm(initialForm(options))}>
            Cancel
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
