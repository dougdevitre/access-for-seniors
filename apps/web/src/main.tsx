import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { NavigatorProvider } from "./lib/NavigatorContext";
import { withoutQuery } from "./lib/addressChoices";
import { installPrintDetails } from "./lib/printDetails";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

installPrintDetails();

// Older links kept choices in a query string, which the host receives. Move them after the "#"
// before the app starts, so a reload or a copied link does not send them again.
const cleaned = withoutQuery(window.location);
if (cleaned !== null) window.history.replaceState(window.history.state, "", cleaned);

createRoot(root).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <NavigatorProvider>
        <App />
      </NavigatorProvider>
    </BrowserRouter>
  </StrictMode>,
);
