import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/components/arc/foundation.css";
import "./index.css";
import { ChangelogPage } from "./site/ChangelogPage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ChangelogPage />
  </StrictMode>,
);
