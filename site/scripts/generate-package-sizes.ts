import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchPackageSizes } from "../src/lib/bundle-size";
import type { PackageSize } from "../src/lib/package-size";
import { useCommittedArtifacts } from "./ci-env.js";

type PackageSizeSnapshot = {
  updatedAt: string;
  packages: PackageSize[];
};

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = path.join(
  siteRoot,
  "src",
  "generated",
  "package-sizes.json",
);

async function readPrevious(): Promise<PackageSizeSnapshot | null> {
  try {
    return JSON.parse(await readFile(outputPath, "utf8")) as PackageSizeSnapshot;
  } catch {
    return null;
  }
}

const previous = await readPrevious();
if (useCommittedArtifacts()) {
  if (!previous) {
    throw new Error(
      "CI has no src/generated/package-sizes.json; run `bun run sizes` locally and commit it",
    );
  }
  console.log(
    `CI: using committed package-size snapshot (${previous.packages.length} packages, ${previous.updatedAt})`,
  );
  process.exit(0);
}

let packages: PackageSize[];
try {
  packages = await fetchPackageSizes();
} catch (error) {
  if (!previous) throw error;
  console.warn(
    `npm size fetch failed (${error instanceof Error ? error.message : error}); using committed snapshot`,
  );
  process.exit(0);
}
const unchanged =
  previous && JSON.stringify(previous.packages) === JSON.stringify(packages);
const snapshot: PackageSizeSnapshot = {
  updatedAt: unchanged ? previous.updatedAt : new Date().toISOString(),
  packages,
};
const output = `${JSON.stringify(snapshot, null, 2)}\n`;

if (!unchanged) {
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, output);
  console.log(
    `wrote ${path.relative(siteRoot, outputPath)} (${packages.length} packages)`,
  );
} else {
  console.log("package-size snapshot is already current");
}
