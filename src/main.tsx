import { lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { App } from "./App";
import "./style.css";

// Keep the full static page visible while its entry chunk loads on a direct visit.
const loadLab = () => import("./pages/Lab");
const loadCalculator = () => import("./pages/Calculator");
async function start() {
  const path = location.pathname.toLowerCase().replace(/\/+$/, "");
  const lab = path === "/lab" ? (await loadLab()).default : lazy(loadLab);
  const calculator =
    path === "/calculator"
      ? (await loadCalculator()).default
      : lazy(loadCalculator);
  document.head
    .querySelectorAll("[data-static-meta]")
    .forEach((node) => node.remove());
  createRoot(document.getElementById("root")!).render(
    <HelmetProvider>
      <BrowserRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <App lab={lab} calculator={calculator} />
      </BrowserRouter>
    </HelmetProvider>,
  );
}
void start();
