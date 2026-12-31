// A pretend OpenAI-compatible model for checking Nebo's AI path locally, with no key and no cost.
//   node --no-warnings assistant/mock-model.ts            (listens on http://localhost:11500/v1)
//   MOCK_MODEL=fail ...  answers 500, to see the rule-based fallback
//   MOCK_MODEL=invent ... writes its own made-up answer, to see the helper drop it
//   MOCK_DELAY_MS=3000 ... answers late, to see a late answer ignored after the visitor moves on
// Then: GUIDE_MODEL_URL=http://localhost:11500/v1 GUIDE_MODEL=mock GUIDE_NATURAL_ANSWERS=true npm run dev:ai
import { createServer } from "node:http";

const port = Number(process.env.MOCK_PORT ?? 11500);
const mode = process.env.MOCK_MODEL ?? "ok";
const delay = Number(process.env.MOCK_DELAY_MS ?? 0);

createServer((incoming, outgoing) => {
  let body = "";
  incoming.on("data", (chunk) => { body += chunk; });
  incoming.on("end", () => {
    if (mode === "fail") {
      outgoing.writeHead(500).end();
      return;
    }
    let content = "0";
    try {
      const { messages } = JSON.parse(body) as { messages: Array<{ role: string; content: string }> };
      const system = messages[0]?.content ?? "";
      // On a case study the helper lists the project's approved sentences as "F<n>. ..."; pick the one about the role.
      const role = /^F(\d+)\. .*(developer|engineer)/im.exec(system)?.[1];
      if (mode === "invent") content = "A: He cut costs by 45% and led the team.";
      else if (role) content = `F${role}`;
    } catch {
      content = "0";
    }
    setTimeout(() => {
      outgoing.writeHead(200, { "Content-Type": "application/json" });
      outgoing.end(JSON.stringify({ choices: [{ message: { content } }] }));
    }, delay);
  });
}).listen(port, "127.0.0.1", () => console.log(`  Mock model (${mode}): http://localhost:${port}/v1`));
