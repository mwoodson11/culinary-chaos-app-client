import { List, ListItem, ListItemText, Paper, Typography } from "@mui/material";
import { useGameSessionStore } from "../../store/gameSessionStore";
import { challengeOutcome } from "../../utils/challengeText";
import { describeReward } from "../../utils/describeReward";

const formatTime = (timestamp: number) =>
  new Date(timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

// Past challenges, newest first.
export default function ChallengeHistory() {
  const pastChallenges = useGameSessionStore((state) => state.pastChallenges);
  return (
    <Paper variant="outlined" sx={{ borderRadius: 4, p: 2.5 }}>
      <Typography variant="subtitle1" fontWeight={700}>
        Past challenges
      </Typography>
      {pastChallenges.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          No challenges yet.
        </Typography>
      ) : (
        <List dense aria-label="Past challenges">
          {pastChallenges.map((challenge) => (
            <ListItem key={challenge.id} disableGutters>
              <ListItemText
                primary={challenge.name}
                secondary={`${challengeOutcome(challenge, null)} · ${describeReward(challenge.reward)} · ${formatTime(challenge.createdAt)}`}
              />
            </ListItem>
          ))}
        </List>
      )}
    </Paper>
  );
}
