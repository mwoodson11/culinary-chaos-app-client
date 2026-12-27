import { Button, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { useState, type FormEvent } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { ChallengeDraft, ChallengeFormOptions, ChallengeGame, ChallengeType } from "../../types/game";
import { initialRewardDraft, isRewardDraftValid, toReward, type RewardDraft } from "../../utils/rewardDraft";
import RewardPicker from "../challenges/RewardPicker";

interface FormState {
  type: ChallengeType;
  game: ChallengeGame;
  description: string;
  name: string;
  reward: RewardDraft;
}

function initialForm(options: ChallengeFormOptions): FormState {
  return {
    type: "standard",
    game: options.games[0]?.id ?? "alphabet",
    description: "",
    name: "",
    reward: initialRewardDraft(options.defaultPointsReward),
  };
}

function toDraft(form: FormState): ChallengeDraft {
  return {
    type: form.type,
    ...(form.type === "standard" ? { game: form.game } : { description: form.description.trim() }),
    name: form.name.trim() || undefined,
    reward: toReward(form.reward),
  };
}

function isValid(form: FormState, options: ChallengeFormOptions): boolean {
  if (form.type === "inPerson" && form.description.trim() === "") return false;
  return isRewardDraftValid(form.reward, options.maxPointsReward);
}

// "Create new challenge" (HostGameChallenges.png). Choices and limits come
// from the server's config via formOptions.
export default function ChallengeForm({ options }: { options: ChallengeFormOptions }) {
  const activateChallenge = useGameSessionStore((state) => state.activateChallenge);
  const effectsLocked = useGameSessionStore((state) => state.effectsLocked);
  const [form, setForm] = useState<FormState>(() => initialForm(options));
  const update = (patch: Partial<FormState>) => setForm((current) => ({ ...current, ...patch }));

  const valid = isValid(form, options) && !(effectsLocked && form.reward.kind !== "points");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (valid) activateChallenge(toDraft(form));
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
        <RewardPicker
          value={form.reward}
          pointsOnly={effectsLocked}
          onChange={(patch) => setForm((current) => ({ ...current, reward: { ...current.reward, ...patch } }))}
        />
        <Stack direction="row" spacing={1.5}>
          <Button type="submit" variant="contained" size="large" sx={{ flex: 1 }} disabled={!valid}>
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
