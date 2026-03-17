import { bench, group, run } from "mitata";
import { QRCodeCanvas } from '@loskir/styled-qr-code-node';
import { generateQrStyledSvg } from "../napi/index.js";

// Import WASM - need to initialize it first
const wasmModule = await import("../wasm/index.js");
await wasmModule.default();
const wasm = wasmModule;

// Parse command line arguments for filtering
const args = process.argv.slice(2);
const filter = args.find(arg => !arg.startsWith('--')) || 'all';
const onlyNapi = args.includes('--napi');
const onlyWasm = args.includes('--wasm');
const onlyNode = args.includes('--node');

const testContent = "https://fastqrjs.com/benchmark-test-data";
        generateQrStyledSvg("https://fastqrjs.com/some/path?query=value", { dotsType: "square-rounded" });
          "https://fastqrjs.com/very/long/path/with/many/segments?param1=value1&param2=value2&param3=value3#hash",
          data: "https://fastqrjs.com/some/path?query=value",
          data: "https://fastqrjs.com/very/long/path/with/many/segments?param1=value1&param2=value2&param3=value3#hash",
          dotsOptions: { type: 'extra-rounded', color: '#000000' }
        });
        await qr.toDataUrl('svg');
      });
    }
  });
}

await run();

console.log("\n=== Summary ===");
console.log("NAPI: Native Node.js bindings (compiled Rust) - fastest");
console.log("WASM: WebAssembly bindings - good performance, portable");
console.log("styled-qr-code-node: Pure Node.js implementation - most feature-rich");
console.log("\nNote: styled-qr-code-node has different styling option names:");
console.log("  - 'extra-rounded' instead of 'square-rounded' for dots");
console.log("  - Background gradient options not directly comparable");
console.log("\nWASM initialization overhead is not included in benchmarks.");
