import { simulate, type Config } from "./simulator";
self.onmessage = ({ data }: MessageEvent<Config>) =>
  self.postMessage(simulate(data));
