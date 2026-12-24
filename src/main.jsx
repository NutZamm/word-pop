import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/main.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Word Pop root element was not found.");
}

createRoot(rootElement).render(<App />);
