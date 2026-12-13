import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App.jsx";
import { setupInterceptors } from "./app/setupInterceptors.js";
import { store } from "./app/store.js";
import "./app/index.css";

setupInterceptors(store);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
