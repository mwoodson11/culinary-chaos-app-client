import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import {
  Box,
  Button,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import type { AutomationMode, ChallengeFormOptions, ChallengeGame } from "../../types/game";
import RewardPicker from "../challenges/RewardPicker";
import { isThresholdValid, newRow, type AutomationDraft, type ScheduleRowDraft } from "./scheduleDraft";

interface SectionProps {
  draft: AutomationDraft;
  onChange: (draft: AutomationDraft) => void;
  options: ChallengeFormOptions | null;
  gameTimeMinutes: number;
}

function ScheduleRow({
  row,
  index,
  mode,
  options,
  gameTimeMinutes,
  onChange,
  onRemove,
}: {
  row: ScheduleRowDraft;
  index: number;
  mode: AutomationMode;
  options: ChallengeFormOptions;
  gameTimeMinutes: number;
  onChange: (patch: Partial<ScheduleRowDraft>) => void;
  onRemove: () => void;
}) {
  const invalid = row.at !== "" && !isThresholdValid(row.at);
  const pastGameTime = mode === "time" && isThresholdValid(row.at) && Number(row.at) > gameTimeMinutes;
  const label = `Challenge ${index + 1}: `;
  return (
    <Paper variant="outlined" component="section" aria-label={`Scheduled challenge ${index + 1}`} sx={{ p: 1.5, borderRadius: 2 }}>
      <Stack spacing={1.25}>
        <Stack direction="row" spacing={1} alignItems="flex-start">
          <TextField
            size="small"
            label={`${label}${mode === "time" ? "Minute" : "After purchases"}`}
            value={row.at}
            onChange={(event) => onChange({ at: event.target.value.replace(/[^0-9.]/g, "") })}
            error={invalid}
            slotProps={{ htmlInput: { inputMode: "numeric" } }}
            sx={{ width: 190 }}
          />
          <TextField
            select
            size="small"
            label={`${label}Game`}
            value={row.game}
            onChange={(event) => onChange({ game: event.target.value as ChallengeGame })}
            sx={{ flex: 1 }}
          >
            {options.games.map((game) => (
              <MenuItem key={game.id} value={game.id}>
                {game.name}
              </MenuItem>
            ))}
          </TextField>
          <IconButton aria-label={`Remove challenge ${index + 1}`} onClick={onRemove}>
            <DeleteOutlineIcon />
          </IconButton>
        </Stack>
        {(invalid || pastGameTime) && (
          <Typography variant="caption" color={invalid ? "error" : "warning.dark"}>
            {invalid ? "Use a whole number of 1 or more" : "Past the game time; fires only if time is added"}
          </Typography>
        )}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ "& > *": { flex: 1 } }}>
          <RewardPicker
            size="small"
            labelPrefix={label}
            value={row.reward}
            onChange={(patch) => onChange({ reward: { ...row.reward, ...patch } })}
          />
        </Stack>
      </Stack>
    </Paper>
  );
}

// "Automated challenges" in the Game settings dialog (HostLobbyEditRules2.png).
export default function AutomatedChallengesSection({ draft, onChange, options, gameTimeMinutes }: SectionProps) {
  const updateRow = (key: number, patch: Partial<ScheduleRowDraft>) =>
    onChange({ ...draft, rows: draft.rows.map((row) => (row.key === key ? { ...row, ...patch } : row)) });
  const canAdd = options !== null && draft.rows.length < options.maxScheduledChallenges;

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>
            Automated challenges
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Automatically trigger challenges during the game.
          </Typography>
        </Box>
        <Switch
          checked={draft.enabled}
          onChange={(event) =>
            onChange({
              ...draft,
              enabled: event.target.checked,
              rows: event.target.checked && draft.rows.length === 0 && options ? [newRow(options)] : draft.rows,
            })
          }
          slotProps={{ input: { "aria-label": "Automated challenges" } }}
        />
      </Stack>
      {draft.enabled && !options && (
        <Typography variant="body2" color="text.secondary">
          Loading…
        </Typography>
      )}
      {draft.enabled && options && (
        <>
          <RadioGroup
            row
            aria-label="Trigger by"
            value={draft.mode}
            onChange={(event) => onChange({ ...draft, mode: event.target.value as AutomationMode })}
          >
            <FormControlLabel value="time" control={<Radio size="small" />} label="Game time" />
            <FormControlLabel value="purchases" control={<Radio size="small" />} label="Purchases" />
          </RadioGroup>
          <Typography variant="caption" color="text.secondary">
            Each challenge opens on its own, gives players{" "}
            {Math.round(options.joinWindowMs / 1000)} seconds to join, then starts.
          </Typography>
          {draft.rows.map((row, index) => (
            <ScheduleRow
              key={row.key}
              row={row}
              index={index}
              mode={draft.mode}
              options={options}
              gameTimeMinutes={gameTimeMinutes}
              onChange={(patch) => updateRow(row.key, patch)}
              onRemove={() => onChange({ ...draft, rows: draft.rows.filter((r) => r.key !== row.key) })}
            />
          ))}
          {draft.rows.length === 0 && (
            <Typography variant="body2" color="error">
              Add at least one challenge, or turn automated challenges off.
            </Typography>
          )}
          <Button
            startIcon={<AddIcon />}
            onClick={() => onChange({ ...draft, rows: [...draft.rows, newRow(options)] })}
            disabled={!canAdd}
            sx={{ alignSelf: "flex-start" }}
          >
            Add challenge
          </Button>
        </>
      )}
    </Stack>
  );
}
