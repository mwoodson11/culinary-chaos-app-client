import { Alert, Box, Stack, Typography } from "@mui/material";
import { useEffect } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";
import { isChallengeLive } from "../../utils/challengeText";
import ChallengeForm from "./ChallengeForm";
import ChallengeHistory from "./ChallengeHistory";
import LiveChallengePanel from "./LiveChallengePanel";

// Host dashboard "Challenges" tab (challenges spec; HostGameChallenges.png):
// the form when nothing is live, otherwise the live panel; history below.
export default function HostChallengesTab() {
  const gameid = useGameSessionStore((state) => state.gameid);
  const challenge = useGameSessionStore((state) => state.challenge);
  const options = useGameSessionStore((state) => state.challengeFormOptions);
  const notice = useGameSessionStore((state) => state.challengeNotice);
  const requestChallengeState = useGameSessionStore((state) => state.requestChallengeState);
  const requestPastChallenges = useGameSessionStore((state) => state.requestPastChallenges);

  useEffect(() => {
    if (!gameid) return;
    requestChallengeState();
    requestPastChallenges();
  }, [gameid, requestChallengeState, requestPastChallenges]);

  return (
    <Stack spacing={2} sx={{ textAlign: "left" }}>
      <Box>
        <Typography variant="subtitle1" fontWeight={700}>
          Challenge management
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Create and manage challenges for players to compete in.
        </Typography>
      </Box>
      {notice && <Alert severity="warning">{notice}</Alert>}
      {isChallengeLive(challenge) ? (
        <LiveChallengePanel challenge={challenge} options={options} />
      ) : options ? (
        <ChallengeForm options={options} />
      ) : (
        <Typography variant="body2" color="text.secondary">
          Loading…
        </Typography>
      )}
      <ChallengeHistory />
    </Stack>
  );
}
