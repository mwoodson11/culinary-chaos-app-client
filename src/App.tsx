import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { Route, Routes } from "react-router-dom";
import CreateGameView from "./views/CreateGameView";
import HomeView from "./views/HomeView";
import JoinGameView from "./views/JoinGameView";
import LobbyView from "./views/LobbyView";

const theme = createTheme({
  palette: {
    primary: { main: "#4f63d8" },
  },
  shape: { borderRadius: 12 },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Routes>
        <Route path="/" element={<HomeView />} />
        <Route path="/create" element={<CreateGameView />} />
        <Route path="/join" element={<JoinGameView />} />
        <Route path="/lobby" element={<LobbyView />} />
      </Routes>
    </ThemeProvider>
  );
}

export default App;
