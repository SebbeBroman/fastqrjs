import { copyFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const sourceDirectory = resolve(root, process.argv[2] ?? "napi");

const targets = ["darwin-arm64", "linux-arm64-gnu", "linux-x64-gnu"];

let copied = 0;

for (const target of targets) {
  const filename = `fast-qr-napi.${target}.node`;
  const source = join(sourceDirectory, filename);

  if (!existsSync(source)) continue;

  const destination = join(root, "napi", "npm", target, filename);
  copyFileSync(source, destination);
  console.log(`Prepared ${target}`);
  copied += 1;
}

if (copied === 0) {
  throw new Error(
    `No fast-qr-napi.*.node artifacts found in ${sourceDirectory}`,
  );
}

console.log(`Prepared ${copied} native package${copied === 1 ? "" : "s"}.`);
