import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { mkdtemp, rm, writeFile, readFile } from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Server } from "node:http";
import { ConfigBuilder, runServer } from "verdaccio";

const root = join(import.meta.dir, "..");
const fullWasmBinary = join(root, "wasm", "full", "fast_qr_wasm_bg.wasm");
const smolWasmBinary = join(root, "wasm", "smol", "fast_qr_wasm_bg.wasm");
const pkg = JSON.parse(await Bun.file(join(root, "package.json")).text()) as {
  version: string;
};
const packageVersion = pkg.version;

function currentNativeTarget(): string {
  if (process.platform === "darwin") {
    return `darwin-${process.arch}`;
  }
  if (process.platform === "win32") {
    return `win32-${process.arch}-msvc`;
  }
  if (process.platform === "linux") {
    const report = process.report?.getReport() as
      { header?: { glibcVersionRuntime?: string } } | undefined;
    const libc = report?.header?.glibcVersionRuntime ? "gnu" : "musl";
    return `linux-${process.arch}-${libc}`;
  }
  throw new Error(
    `Unsupported test platform: ${process.platform}-${process.arch}`,
  );
}

const nativeTarget = currentNativeTarget();
const nativePackageDir = join(root, "napi", "npm", nativeTarget);
const hasNativePackage = existsSync(nativePackageDir);

type VerdaccioApp = {
  listen: (port: number, host: string, cb?: () => void) => Server;
};

describe("publish e2e (verdaccio)", () => {
  let storageDir: string;
  let consumerDir: string;
  let registryUrl: string;
  let server: Server | undefined;

  beforeAll(async () => {
    expect(existsSync(fullWasmBinary)).toBe(true);
    expect(existsSync(smolWasmBinary)).toBe(true);

    storageDir = await mkdtemp(join(tmpdir(), "fastqrjs-verdaccio-"));
    consumerDir = await mkdtemp(join(tmpdir(), "fastqrjs-consumer-"));

    const config = ConfigBuilder.build()
      .addStorage(join(storageDir, "storage"))
      .addAuth({
        htpasswd: {
          file: join(storageDir, "htpasswd"),
          // -1 disables registration in Verdaccio 6; allow a few e2e users.
          max_users: 10,
        },
      })
      .addPackageAccess("**", {
        access: "$all",
        publish: "$all",
        unpublish: "$all",
      })
      .addLogger({ type: "stdout", format: "pretty", level: "error" })
      .addWeb({ enable: false })
      .getConfig() as Record<string, unknown>;

    // Verdaccio 6 requires configPath when starting from an in-memory config object.
    config.configPath = join(storageDir, "config.yaml");

    const app = (await runServer(config)) as VerdaccioApp;
    server = await new Promise<Server>((resolve, reject) => {
      const s = app.listen(0, "127.0.0.1", () => resolve(s));
      s.on("error", reject);
    });

    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("expected TCP listen address");
    }
    registryUrl = `http://127.0.0.1:${address.port}`;

    // Modern npm refuses to publish without a token, even to anonymous registries.
    const userRes = await fetch(`${registryUrl}/-/user/org.couchdb.user:e2e`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "e2e",
        password: "e2e-password",
        email: "e2e@example.com",
      }),
    });
    if (!userRes.ok) {
      throw new Error(
        `verdaccio adduser failed: ${userRes.status} ${await userRes.text()}`,
      );
    }
    const { token } = (await userRes.json()) as { token: string };
    if (!token) {
      throw new Error("verdaccio adduser did not return a token");
    }

    await writeFile(
      join(storageDir, ".npmrc"),
      [
        `registry=${registryUrl}`,
        `//127.0.0.1:${address.port}/:_authToken=${token}`,
        "",
      ].join("\n"),
    );
  }, 60_000);

  afterAll(async () => {
    await new Promise<void>((resolve) => {
      if (!server) {
        resolve();
        return;
      }
      server.close(() => resolve());
    });
    await Promise.allSettled([
      rm(storageDir, { recursive: true, force: true }),
      rm(consumerDir, { recursive: true, force: true }),
    ]);
  });

  it("publishes the wrapper with native loader and runs the WASM entry", async () => {
    if (hasNativePackage) {
      const publishNative = Bun.spawn(
        [
          "npm",
          "publish",
          `--registry=${registryUrl}`,
          "--ignore-scripts",
          "--tag=e2e",
          `--userconfig=${join(storageDir, ".npmrc")}`,
        ],
        {
          cwd: nativePackageDir,
          stdout: "pipe",
          stderr: "pipe",
          env: {
            ...process.env,
            npm_config_registry: registryUrl,
          },
        },
      );
      const [nativeOut, nativeErr, nativeCode] = await Promise.all([
        new Response(publishNative.stdout).text(),
        new Response(publishNative.stderr).text(),
        publishNative.exited,
      ]);
      if (nativeCode !== 0) {
        throw new Error(
          `native npm publish failed:\n${nativeOut}\n${nativeErr}`,
        );
      }
    }

    const publish = Bun.spawn(
      [
        "npm",
        "publish",
        `--registry=${registryUrl}`,
        "--ignore-scripts",
        "--tag=e2e",
        `--userconfig=${join(storageDir, ".npmrc")}`,
      ],
      {
        cwd: root,
        stdout: "pipe",
        stderr: "pipe",
        env: {
          ...process.env,
          npm_config_registry: registryUrl,
        },
      },
    );
    const [publishOut, publishErr, publishCode] = await Promise.all([
      new Response(publish.stdout).text(),
      new Response(publish.stderr).text(),
      publish.exited,
    ]);
    if (publishCode !== 0) {
      throw new Error(`npm publish failed:\n${publishOut}\n${publishErr}`);
    }

    await writeFile(
      join(consumerDir, "package.json"),
      JSON.stringify({
        name: "fastqrjs-consumer",
        private: true,
        type: "module",
      }),
    );
    await writeFile(join(consumerDir, ".npmrc"), `registry=${registryUrl}\n`);

    const install = Bun.spawn(
      [
        "npm",
        "install",
        `fastqrjs@${packageVersion}`,
        `--registry=${registryUrl}`,
      ],
      {
        cwd: consumerDir,
        stdout: "pipe",
        stderr: "pipe",
      },
    );
    const [installOut, installErr, installCode] = await Promise.all([
      new Response(install.stdout).text(),
      new Response(install.stderr).text(),
      install.exited,
    ]);
    if (installCode !== 0) {
      throw new Error(`npm install failed:\n${installOut}\n${installErr}`);
    }

    const installedRoot = join(consumerDir, "node_modules", "fastqrjs");
    const installedFullWasm = join(
      installedRoot,
      "wasm",
      "full",
      "fast_qr_wasm_bg.wasm",
    );
    const installedSmolWasm = join(
      installedRoot,
      "wasm",
      "smol",
      "fast_qr_wasm_bg.wasm",
    );
    expect(existsSync(installedFullWasm)).toBe(true);
    expect(existsSync(installedSmolWasm)).toBe(true);
    expect(existsSync(join(installedRoot, "napi", "index.js"))).toBe(true);
    expect(
      existsSync(join(consumerDir, "node_modules", `fastqrjs-${nativeTarget}`)),
    ).toBe(hasNativePackage);

    const installedFiles = readdirSync(installedRoot, { recursive: true }).map(
      String,
    );
    expect(installedFiles.some((f) => f.endsWith(".node"))).toBe(false);

    const wrapperEntry = pathToFileURL(
      join(installedRoot, "dist", "index.js"),
    ).href;
    const wrapper = await import(wrapperEntry);
    const wrapperSvg = await wrapper.generateSvg(
      "https://fastqrjs.com/wrapper",
    );
    expect(wrapperSvg).toContain("<svg");

    if (hasNativePackage) {
      const nativeEntry = pathToFileURL(
        join(installedRoot, "napi", "index.js"),
      ).href;
      const native = await import(nativeEntry);
      expect(typeof native.generateQrSvg).toBe("function");
      expect(native.generateQrSvg("native-binding-check")).toContain("<svg");
    }

    const smolWrapper = await import(
      `${pathToFileURL(join(installedRoot, "dist", "node-smol.js")).href}`
    );
    const nativePng = await smolWrapper.generatePng("smol-native-check");
    expect(nativePng[0]).toBe(0x89);
    expect(smolWrapper.generateSvg).toBeUndefined();

    // web-target glue defaults to fetch(URL); pass bytes so Node/Bun can init.
    const wasmBytes = await readFile(installedFullWasm);
    const wasmEntry = pathToFileURL(
      join(installedRoot, "wasm", "full", "index.js"),
    ).href;
    const wasm = await import(wasmEntry);
    await wasm.default({
      module_or_path: wasmBytes.buffer.slice(
        wasmBytes.byteOffset,
        wasmBytes.byteOffset + wasmBytes.byteLength,
      ),
    });

    const wasmOptions = new wasm.QROptions();
    const wasmSvg = wasm.generate_qr_svg("https://fastqrjs.com", wasmOptions);
    expect(wasmSvg).toContain("<svg");
    expect(wasmSvg).toContain("</svg>");

    const smolBytes = await readFile(installedSmolWasm);
    const smolWasm = await import(
      pathToFileURL(join(installedRoot, "wasm", "smol", "index.js")).href
    );
    await smolWasm.default({ module_or_path: smolBytes });
    expect(smolWasm.generate_qr_matrix("smol-wasm").length).toBeGreaterThan(0);
    expect(smolWasm.generate_qr_svg).toBeUndefined();
  }, 120_000);
});
