import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import { RaidHost } from "./ui/screens/RaidHost";
import "./style.css";
import "./fantasy.css";
import "./home.css";
import "./battle.css";
import "./classic.css";

// ?sensei=1 は、先生の大画面（みんなでボス）
const sensei = new URLSearchParams(location.search).has("sensei");
createRoot(document.getElementById("root")!).render(sensei ? <RaidHost /> : <App />);
