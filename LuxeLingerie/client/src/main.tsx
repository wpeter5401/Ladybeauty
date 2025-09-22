import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

try {
  createRoot(document.getElementById("root")!).render(<App />);
} catch (e) {
  console.error("App render error:", e);
  const root = document.getElementById("root");
  if (root) root.innerHTML = `<pre style='color:red'>${e instanceof Error ? e.stack : e}</pre>`;
}
