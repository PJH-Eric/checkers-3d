import { choose } from "./shared/ai";
onmessage = (e) =>
  postMessage(choose(...([e.data.g, e.data.level] as [any, number])));
