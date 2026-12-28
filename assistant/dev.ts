// Starts the site and the model server together: `npm run dev:ai`.
import { spawn } from "node:child_process";

const port = process.env.GUIDE_PORT ?? "8787";
const options = { stdio: "inherit" as const, env: { ...process.env, NEXT_PUBLIC_GUIDE_URL: `http://localhost:${port}/` } };
console.log("\n  Portfolio: http://localhost:3000/Aman_Rakhade_Portfolio\n");
const children = [
  spawn(process.execPath, ["--no-warnings", "assistant/server.ts"], options),
  spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack"], options),
];
const stop = () => children.forEach((child) => child.kill());
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
children.forEach((child) => child.on("exit", stop));
