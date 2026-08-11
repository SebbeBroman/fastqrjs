import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchPackageSizes } from "../src/lib/bundle-size";
import type { PackageSize } from "../src/lib/package-size";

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

const [previous, packages] = await Promise.all([
  readPrevious(),
  fetchPackageSizes(),
]);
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
