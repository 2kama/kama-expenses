import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const templatePath = join(root, "src/service-worker.js");
const outputPath = join(root, "public/sw.js");

function addDirectory(directory, hash) {
  const entries = readdirSync(directory, { withFileTypes: true }).sort((left, right) =>
    left.name.localeCompare(right.name),
  );

  for (const entry of entries) {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      addDirectory(path, hash);
      continue;
    }

    if (entry.name === "sw.js") {
      continue;
    }

    hash.update(relative(root, path));
    hash.update(readFileSync(path));
  }
}

function buildStamp() {
  if (process.env.NODE_ENV !== "production") {
    return "development";
  }

  const hash = createHash("sha256");
  addDirectory(join(root, "src"), hash);
  addDirectory(join(root, "public"), hash);
  hash.update(readFileSync(join(root, "next.config.ts")));
  return hash.digest("hex").slice(0, 16);
}

const output = readFileSync(templatePath, "utf8").replaceAll("__KAMA_BUILD__", buildStamp());

if (!existsSync(outputPath) || readFileSync(outputPath, "utf8") !== output) {
  writeFileSync(outputPath, output);
}
