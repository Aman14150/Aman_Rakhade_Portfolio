// After `next build`: the static export writes prefetch files for dynamic routes in folders
// (projects/fax/__next.projects/$d$id/__PAGE__.txt), but the browser asks for one flat name
// (projects/fax/__next.projects.$d$id.__PAGE__.txt). Static hosts like GitHub Pages then answer 404
// and the router falls back to a full fetch. This copies each nested file to the flat name as well.
import { copyFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../out/", import.meta.url));
let copied = 0;

function filesIn(folder) {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

function walk(folder) {
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (!statSync(path).isDirectory()) continue;
    if (name.startsWith("__next.")) {
      for (const file of filesIn(path)) {
        copyFileSync(file, join(folder, `${name}.${relative(path, file).split(sep).join(".")}`));
        copied += 1;
      }
    } else if (name !== "_next") {
      walk(path);
    }
  }
}

walk(OUT);
console.log(`flatten-segments: ${copied} prefetch file(s) copied to flat names`);
