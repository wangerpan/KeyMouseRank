import { FloatingView } from "./components/Floating";
import { getCurrentWindow } from "@tauri-apps/api/window";
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {"__TAURI_INTERNALS__" in window && getCurrentWindow().label === "floating" ? <FloatingView /> : <App />}
  </React.StrictMode>,
);
