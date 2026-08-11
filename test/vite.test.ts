import { describe, expect, it } from "bun:test";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dir, "..");

async function walk(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? walk(path) : [path];
    }),
  );
  return nested.flat();
}

async function viteBuild(fixture: string, outDir: string) {
  const proc = Bun.spawn(
    [
      "bun",
      join(root, "node_modules", "vite", "bin", "vite.js"),
      "build",
      "--outDir",
      outDir,
    ],
    { cwd: fixture, stdout: "pipe", stderr: "pipe" },
  );
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { exitCode, output: `${stdout}\n${stderr}` };
}

function expectCleanViteBuild(exitCode: number, output: string) {
  expect(exitCode).toBe(0);
  expect(output).not.toContain("externalized for browser compatibility");
  expect(output).not.toContain("EMPTY_IMPORT_META");
  expect(output).not.toContain("will be replaced with an empty object");
}

describe("Vite browser and worker integration", () => {
  it("selects browser entries without Node warnings or duplicated artifacts", async () => {
    const fixture = await mkdtemp(join(tmpdir(), "fastqrjs-vite-"));
    await mkdir(join(fixture, "src"), { recursive: true });
    await mkdir(join(fixture, "node_modules"), { recursive: true });
    await symlink(root, join(fixture, "node_modules", "fastqrjs"), "dir");

    await writeFile(
      join(fixture, "index.html"),
      '<div id="app"></div><script type="module" src="/src/main.js"></script>',
    );
    await writeFile(
      join(fixture, "src", "main.js"),
      [
        'import { generateSvg } from "fastqrjs/styled";',
        'generateSvg("main").then((svg) => document.querySelector("#app").innerHTML = svg);',
        'new Worker(new URL("./worker.js", import.meta.url), { type: "module" });',
      ].join("\n"),
    );
    await writeFile(
      join(fixture, "src", "worker.js"),
      [
        'import { generatePng } from "fastqrjs/smol";',
        'generatePng("worker").then((png) => postMessage(png.length));',
      ].join("\n"),
    );

    const { exitCode, output } = await viteBuild(fixture, "dist");
    expectCleanViteBuild(exitCode, output);

    const files = await walk(join(fixture, "dist"));
    const wasmFiles = files.filter((file) => file.endsWith(".wasm"));
    const sizes = await Promise.all(
      wasmFiles.map(async (file) => (await readFile(file)).byteLength),
    );
    sizes.sort((a, b) => a - b);
    const expectedSizes = await Promise.all([
      readFile(join(root, "wasm", "smol", "fast_qr_wasm_bg.wasm")),
      readFile(join(root, "wasm", "full", "fast_qr_wasm_bg.wasm")),
    ]).then((buffers) =>
      buffers.map((buffer) => buffer.byteLength).sort((a, b) => a - b),
    );

    expect(wasmFiles).toHaveLength(2);
    expect(sizes).toEqual(expectedSizes);

    const bundledJavaScript = (
      await Promise.all(
        files
          .filter((file) => file.endsWith(".js"))
          .map((file) => readFile(file, "utf8")),
      )
    ).join("\n");
    expect(bundledJavaScript).not.toContain("node:fs/promises");
    expect(bundledJavaScript).not.toContain("import.meta.resolve");

    await writeFile(
      join(fixture, "src", "main.js"),
      'import { generatePng } from "fastqrjs/smol"; generatePng("png-only");',
    );
    const pngBuild = await viteBuild(fixture, "dist-png");
    expectCleanViteBuild(pngBuild.exitCode, pngBuild.output);
    const pngOnlyWasm = (await walk(join(fixture, "dist-png"))).filter((file) =>
      file.endsWith(".wasm"),
    );
    expect(pngOnlyWasm).toHaveLength(1);
    expect((await readFile(pngOnlyWasm[0])).byteLength).toBe(expectedSizes[0]);

    await writeFile(
      join(fixture, "src", "main.js"),
      'import { generateSvg } from "fastqrjs/styled"; generateSvg("svg-only");',
    );
    const styledBuild = await viteBuild(fixture, "dist-styled");
    expectCleanViteBuild(styledBuild.exitCode, styledBuild.output);
    const styledOnlyWasm = (await walk(join(fixture, "dist-styled"))).filter(
      (file) => file.endsWith(".wasm"),
    );
    expect(styledOnlyWasm).toHaveLength(1);
    expect((await readFile(styledOnlyWasm[0])).byteLength).toBe(
      expectedSizes[1],
    );

    await writeFile(
      join(fixture, "src", "main.js"),
      [
        'import { generatePng, generateSvg } from "fastqrjs";',
        'generatePng("root-png");',
        'generateSvg("root-svg");',
      ].join("\n"),
    );
    const rootBuild = await viteBuild(fixture, "dist-root");
    expectCleanViteBuild(rootBuild.exitCode, rootBuild.output);
    const rootWasm = (await walk(join(fixture, "dist-root"))).filter((file) =>
      file.endsWith(".wasm"),
    );
    expect(rootWasm).toHaveLength(2);
    const rootSizes = await Promise.all(
      rootWasm.map(async (file) => (await readFile(file)).byteLength),
    );
    expect(rootSizes.sort((a, b) => a - b)).toEqual(expectedSizes);
  }, 30_000);
});
