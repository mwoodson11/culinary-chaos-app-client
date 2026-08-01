import {
  CssBaseline,
  ThemeProvider,
  Typography,
  createTheme,
} from "@mui/material";
import { Route, Routes } from "react-router-dom";

const theme = createTheme();

function Placeholder() {
  return <Typography variant="h4">Culinary Chaos</Typography>;
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Routes>
        <Route path="/" element={<Placeholder />} />
      </Routes>
    </ThemeProvider>
  );
}

export default App;
