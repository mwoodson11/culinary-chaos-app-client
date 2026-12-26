import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import { Chip, Stack, Typography } from "@mui/material";
import type { Challenge } from "../../types/game";

// "Participants (2)" with a chip per joined player; players who are out are
// struck through.
export default function ParticipantChips({ challenge }: { challenge: Challenge }) {
  return (
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
      <PeopleOutlineIcon fontSize="small" color="action" />
      <Typography variant="body2" color="text.secondary">
        Participants ({challenge.participants.length})
      </Typography>
      {challenge.participants.map((name) => {
        const out = challenge.progress[name]?.out;
        return (
          <Chip
            key={name}
            size="small"
            color={out ? "default" : "primary"}
            variant="outlined"
            label={out ? name : `✓ ${name}`}
            sx={out ? { textDecoration: "line-through" } : undefined}
          />
        );
      })}
    </Stack>
  );
}
