import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";
import solid from "vite-plugin-solid";

const root = fileURLToPath(new URL(".", import.meta.url));
const napiStub = fileURLToPath(new URL("./src/lib/napi-stub.js", import.meta.url));

/** Relative `../napi/index.js` inside the published CJS bundle. */
function stubRelativeNapi(): Plugin {
  return {
    name: "stub-fastqrjs-relative-napi",
    enforce: "pre",
    resolveId(source) {
      if (source === "../napi/index.js" || source.endsWith("/napi/index.js")) {
        return napiStub;
      }
    },
  };
}

export default defineConfig({
  resolve: {
    alias: [
      { find: "~", replacement: fileURLToPath(new URL("./src", import.meta.url)) },
      // Bypass package exports so browsers never resolve a missing napi entry.
      { find: "fastqrjs/napi", replacement: napiStub },
    ],
  },
  server: {
    port: 5173,
    fs: {
      allow: [root],
    },
    proxy: {
      // npmx has no CORS; same-origin proxy keeps client fetches consistent.
      "/api/npmx": {
        target: "https://npmx.dev",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/npmx/, ""),
      },
    },
  },
  preview: {
    proxy: {
      "/api/npmx": {
        target: "https://npmx.dev",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/npmx/, ""),
      },
    },
  },
  assetsInclude: ["**/*.wasm"],
  plugins: [tailwindcss(), stubRelativeNapi(), solid({ ssr: {} })],
  optimizeDeps: {
    include: ["fastqrjs", "qrcode", "qr-code-styling"],
    exclude: ["fastqrjs/wasm"],
  },
  ssr: {
    noExternal: ["fastqrjs"],
  },
});
