import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { Route, Routes } from "react-router-dom";
import DevPreviewView from "./dev/DevPreviewView";
import SessionRestore from "./session/SessionRestore";
import CreateGameView from "./views/CreateGameView";
import GamePlayView from "./views/GamePlayView";
import GameResultsView from "./views/GameResultsView";
import GameRulesView from "./views/GameRulesView";
import HomeView from "./views/HomeView";
import JoinGameView from "./views/JoinGameView";
import LobbyView from "./views/LobbyView";

const theme = createTheme({
  palette: {
    primary: { main: "#4f63d8" },
    // Dark enough for white text on it; `dark` is text on a `light` background.
    warning: { light: "#ffb74d", main: "#b84a00", dark: "#8a3500", contrastText: "#fff" },
  },
  shape: { borderRadius: 12 },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SessionRestore />
      <Routes>
        <Route path="/" element={<HomeView />} />
        <Route path="/create" element={<CreateGameView />} />
        <Route path="/join" element={<JoinGameView />} />
        <Route path="/lobby" element={<LobbyView />} />
        <Route path="/game/rules" element={<GameRulesView />} />
        <Route path="/game/play" element={<GamePlayView />} />
        <Route path="/game/results" element={<GameResultsView />} />
        {import.meta.env.DEV && <Route path="/dev" element={<DevPreviewView />} />}
      </Routes>
    </ThemeProvider>
  );
}

export default App;
