import { start } from "./server.mjs";
// Only the isolated child process has a simulated clock. No HTTP overrides.
const time = Date.parse("2026-12-24T12:00:00Z");
const real = Date.now,
  begin = real();
let offset = -2 * 86400000;
Date.now = () => time + offset + real() - begin;
const server = start(process.argv[2], 8989);
server.once("listening", () => process.send("ready"));
process.on("message", (s) => {
  if (s === "eve") {
    offset = 1000;
    process.send("open");
  }
  if (s === "stop") {
    server.close(() => process.exit());
    server.closeAllConnections();
  }
});
