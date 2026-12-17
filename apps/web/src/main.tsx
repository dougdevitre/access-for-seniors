import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";
import { NavigatorProvider } from "./lib/NavigatorContext";
import { installPrintDetails } from "./lib/printDetails";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

installPrintDetails();

createRoot(root).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <NavigatorProvider>
        <App />
      </NavigatorProvider>
    </BrowserRouter>
  </StrictMode>,
);
