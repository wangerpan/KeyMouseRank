import { ShareWindow } from "./components/ShareCard";
import { FloatingView } from "./components/Floating";
import { getCurrentWindow } from "@tauri-apps/api/window";
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./styles.css";

const label = "__TAURI_INTERNALS__" in window ? getCurrentWindow().label : "main";
function mount() {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      {label === "floating" ? <FloatingView /> : label === "share" ? <ShareWindow /> : <App />}
    </React.StrictMode>,
  );
}

// FloatingView also has a counters-only fallback if the optional artwork fails.
// Keep the renderer out of the main and share windows even when the user has a companion.
if (label === "floating") void import("./studio/motion.js").then(mount, mount);
else mount();
