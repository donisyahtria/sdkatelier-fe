import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./motion.css";
import "./project-gallery.css";
import "./portfolio.css";

// A homepage refresh starts a new visit; links from other pages still honor hashes.
const path = window.location.pathname.replace(/\/$/, "") || "/";
const isHomepage =
  path === "/" ||
  (path === "/preview" &&
    new URLSearchParams(window.location.search).get("view") !== "projects");
if (
  isHomepage &&
  performance.getEntriesByType("navigation")[0]?.type === "reload"
) {
  window.history.scrollRestoration = "manual";
  window.history.replaceState(
    window.history.state,
    "",
    window.location.pathname + window.location.search,
  );
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
