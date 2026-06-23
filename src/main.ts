import { Store } from "./state";
import { ExploreMode } from "./modes/explore";
import { singleCenter } from "./presets";
import "./style.css";

const WIDTH = 121;
const app = document.querySelector<HTMLDivElement>("#app")!;

const store = new Store({
  rule: 22,
  width: WIDTH,
  startRow: singleCenter(WIDTH),
  edge: "book",
  speed: 20,
  running: false,
  mode: "explore",
});

new ExploreMode(app, store);
