import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import "./style.css";
import "./fantasy.css";
import "./home.css";
import "./battle.css";

createRoot(document.getElementById("root")!).render(<App />);
