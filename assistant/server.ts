// Local server for the optional AI helper. Run it with `npm run dev:ai`.
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { createHandler } from "./handler.ts";

const env = process.env;
const port = Number(env.GUIDE_PORT ?? 8787);
const model = env.GUIDE_MODEL ?? "qwen2.5:3b";
const handle = createHandler({
  baseUrl: (env.GUIDE_MODEL_URL ?? "http://localhost:11434/v1").replace(/\/$/, ""),
  model,
  apiKey: env.GUIDE_API_KEY,
  naturalAnswers: env.GUIDE_NATURAL_ANSWERS === "true",
  reasoningEffort: env.GUIDE_REASONING_EFFORT || undefined,
  timeoutMs: env.GUIDE_TIMEOUT_MS ? Number(env.GUIDE_TIMEOUT_MS) : undefined,
  allowedOrigins: (env.GUIDE_ALLOWED_ORIGINS ?? "http://localhost:3000").split(",").map((item) => item.trim()),
});

createServer(async (incoming, outgoing) => {
  const abort = new AbortController();
  outgoing.on("close", () => abort.abort());
  try {
    const headers = new Headers();
    for (const [name, value] of Object.entries(incoming.headers)) if (typeof value === "string") headers.set(name, value);
    const method = incoming.method ?? "GET";
    const hasBody = method !== "GET" && method !== "HEAD";
    const request = new Request(`http://localhost:${port}/`, {
      method,
      headers,
      body: hasBody ? (Readable.toWeb(incoming) as ReadableStream<Uint8Array>) : undefined,
      signal: abort.signal,
      duplex: "half",
    } as RequestInit);
    // This server only listens on this computer, so the socket address is trustworthy.
    const response = await handle(request, incoming.socket.remoteAddress ?? "local");
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    if (!outgoing.headersSent) outgoing.writeHead(500);
    outgoing.end();
  }
}).listen(port, "127.0.0.1", () => console.log(`  Guide AI helper: http://localhost:${port} using ${model}`));
