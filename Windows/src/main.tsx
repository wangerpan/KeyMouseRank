import { ShareWindow } from "./components/ShareCard";
import { FloatingView } from "./components/Floating";
import { getCurrentWindow } from "@tauri-apps/api/window";
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./styles.css";

const label = "__TAURI_INTERNALS__" in window ? getCurrentWindow().label : "main";
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {label === "floating" ? <FloatingView /> : label === "share" ? <ShareWindow /> : <App />}
  </React.StrictMode>,
);
