import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";
import { ThemeProvider } from "./lib/theme.jsx";
import Portal from "./pages/Portal.jsx";
import Room from "./pages/Room.jsx";
import Stage from "./pages/Stage.jsx";
import Admin from "./pages/Admin.jsx";
import Host from "./pages/Host.jsx";
import NotFound from "./pages/NotFound.jsx";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Portal />} />
          <Route path="/e/:code" element={<Room />} />
          <Route path="/e/:code/stage" element={<Stage />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/e/:code" element={<Host />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
