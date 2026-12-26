import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import { Chip, Stack, Typography } from "@mui/material";
import type { Challenge, ChallengeStatus } from "../../types/game";
import { describeReward } from "../../utils/describeReward";

const STATUS_CHIP: Record<ChallengeStatus, { label: string; color: "success" | "warning" | "default" }> = {
  open: { label: "Joining", color: "warning" },
  countdown: { label: "Active", color: "success" },
  running: { label: "Active", color: "success" },
  judging: { label: "Judging", color: "warning" },
  complete: { label: "Done", color: "default" },
  cancelled: { label: "Cancelled", color: "default" },
};

// Name, status chip, description, and reward — shared by the player card and
// the host's live panel.
export default function ChallengeHeader({ challenge }: { challenge: Challenge }) {
  const chip = STATUS_CHIP[challenge.status];
  return (
    <Stack spacing={1}>
      <Stack direction="row" alignItems="flex-start" spacing={1}>
        <EmojiEventsOutlinedIcon color="primary" sx={{ mt: 0.25 }} />
        <Typography variant="subtitle1" fontWeight={700} sx={{ flex: 1 }}>
          {challenge.name}
        </Typography>
        <Chip size="small" label={chip.label.toUpperCase()} color={chip.color} variant="outlined" />
      </Stack>
      <Typography variant="body2" color="text.secondary">
        {challenge.description}
      </Typography>
      <Stack direction="row" spacing={0.75} alignItems="center">
        <CardGiftcardIcon fontSize="small" />
        <Typography variant="body2" fontWeight={600}>
          {describeReward(challenge.reward)}
        </Typography>
      </Stack>
    </Stack>
  );
}
