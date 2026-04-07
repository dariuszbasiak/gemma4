import { Routes, Route } from "react-router-dom";
import { Box, Typography } from "@mui/material";
import Layout from "./components/Layout";
import ChatApp from "./components/ChatApp";
import "./App.css";

function App() {
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  if (isMobile) {
    return (
      <Box sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, textAlign: 'center', bgcolor: 'background.default', color: 'text.primary' }}>
        <Typography variant="h5" color="error">
          Mobile devices are not supported for this heavy WebGPU application. Please open on a desktop browser.
        </Typography>
      </Box>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<ChatApp />} />
        <Route path="c/:id" element={<ChatApp />} />
      </Route>
    </Routes>
  );
}

export default App;
