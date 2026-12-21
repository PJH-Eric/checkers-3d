import { decide } from "./shared/items";
onmessage = (e) => postMessage(decide(e.data.g, e.data.level));
