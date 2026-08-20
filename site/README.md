# fastqrjs demo site

Prerendered Solid 2.0 (`next`) demo and docs for the library.

Uses the **published npm package** (`fastqrjs`) so the playground verifies the real package surface, not the local workspace build.

## Scripts

```bash
cd site
bun install   # or npm / pnpm
bun run dev   # http://localhost:5173
bun run sizes # refresh the npm package-size snapshot
bun run build # refresh data + build + static prerender into dist/client
bun run preview
bun run deploy # upload dist/client with Workers Static Assets
```

## Pages

- `/` — interactive QR playground (`import { generateSvg } from "fastqrjs"`)
- `/bench` — live browser benches vs `qrcode` + `qr-code-styling`, plus latest package sizes
- `/docs` — rendered repository README

## Notes

- Private package (`"private": true`); not published with fastqrjs.
- Depends on `fastqrjs` from the npm registry (see `package.json`).
- Native NAPI bindings are stubbed in Vite — browsers use the package WASM fallback.
- Requires `fastqrjs@0.0.3+` from the registry (0.0.2 shipped mismatched WASM glue).
- Favicon, apple-touch icon, Open Graph image, and web manifest are generated from a styled QR for `https://fastqrjs.com` via `bun run brand` (also runs on `predev` / `prebuild`). The bench OG chart times PNG vs `qrcode` on Node and styled SVG vs `qr-code-styling` in Chromium (`playwright-core` + system Chrome). Set `SKIP_BROWSER_BENCH=1` to reuse `src/generated/og-bench-styled.json`.
- Package sizes are calculated from npm metadata during `prebuild` and embedded in the prerendered `/bench` HTML. No visitor makes npm API requests.

## Deployment

The site deploys through Cloudflare Workers Static Assets. Configuration lives
in `wrangler.jsonc`; the weekly snapshot refresh requires a Workers Builds
Deploy Hook stored as the `DEPLOY_HOOK_URL` secret.
