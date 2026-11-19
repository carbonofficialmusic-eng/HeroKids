/**
 * Capture the real current components with local, synthetic fixtures only.
 * Run: node docs/handbook/capture_finale.mjs
 * Requires the workspace's Chromium binary; does not contact the API.
 */
import { createServer } from "../../artifacts/little-champs/node_modules/vite/dist/node/index.js";
import react from "../../artifacts/little-champs/node_modules/@vitejs/plugin-react/dist/index.js";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const app = path.join(root, "artifacts/little-champs");
const assets = path.join(here, "images/legacy-finale");
const rawAssets = path.join(root, "generated-artifacts/handbook/raw-screenshots");
await mkdir(assets, { recursive: true });
await mkdir(rawAssets, { recursive: true });
// Tailwind's existing configuration resolves content paths from cwd.
process.chdir(app);
const server = await createServer({
  configFile: false,
  root: app,
  cacheDir: path.join(root, "generated-artifacts/handbook/vite-cache"),
  optimizeDeps: { entries: [path.join(here, "fixtures/capture.tsx")] },
  plugins: [react(), {
    name: "handbook-fixtures",
    configureServer(vite) {
      vite.middlewares.use("/__handbook.html", (_req, res) => {
        res.setHeader("Content-Type", "text/html");
        res.end(`<html lang="de"><head><meta charset="utf-8"><title>Handbuch – synthetisches Beispiel</title></head><body><div id="root"></div><script type="module" src="/@vite/client"></script><script type="module">import RefreshRuntime from '/@react-refresh'; RefreshRuntime.injectIntoGlobalHook(window); window.$RefreshReg$ = () => {}; window.$RefreshSig$ = () => (type) => type; window.__vite_plugin_react_preamble_installed__ = true;</script><script type="module" src="/@fs/${here}/fixtures/capture.tsx"></script></body></html>`);
      });
    },
  }],
  resolve: {
    alias: [
      { find: "@/hooks/useLegacyFinale", replacement: path.join(here, "fixtures/legacy-finale.ts") },
      { find: "@", replacement: path.join(app, "src") },
      { find: "@shared", replacement: path.join(root, "lib/legacy-shared/src") },
      { find: "@assets", replacement: path.join(root, "attached_assets") },
      // Fixtures live outside the app, but must use the app's module instances.
      ...["react", "react-dom", "react-i18next", "i18next"].map(name => ({
        find: new RegExp(`^${name}(/.*)?$`),
        replacement: path.join(app, "node_modules", name) + "$1",
      })),
    ],
    dedupe: ["react", "react-dom"],
  },
  server: { host: "127.0.0.1", port: 5199, strictPort: true, fs: { strict: false } },
});
try {
  await server.listen();
  for (const [mode, size, crop] of [
    ["intro", "760,820", [150, 85, 610, 735]],
    ["settings", "760,540", [110, 55, 650, 370]],
    ["winner", "760,950", [150, 130, 610, 820]],
    ["result", "760,700", [110, 55, 650, 530]],
    ["medal", "420,320", [125, 70, 295, 280]],
  ]) {
    const profile = path.join(root, "generated-artifacts/handbook/chromium", mode);
    await new Promise((resolve, reject) => {
      const process = spawn("chromium", [
        "--headless", "--no-sandbox", "--disable-gpu", "--no-proxy-server",
        "--force-prefers-reduced-motion",
        "--disable-background-networking", "--hide-scrollbars", "--force-device-scale-factor=1",
        `--user-data-dir=${profile}`, `--window-size=${size}`,
        "--virtual-time-budget=12000", "--run-all-compositor-stages-before-draw",
        `--screenshot=${path.join(rawAssets, mode + ".png")}`,
        `http://127.0.0.1:5199/__handbook.html#${mode}`,
      ], { stdio: ["ignore", "ignore", "pipe"] });
      let errors = "";
      process.stderr.on("data", chunk => { errors += chunk; });
      process.on("error", reject);
      process.on("exit", code => code === 0 ? resolve() : reject(new Error(errors)));
    });
    // Only remove empty surroundings, never alter the captured UI.
    await new Promise((resolve, reject) => {
      const process = spawn("python", ["-c",
        "from PIL import Image; import sys; Image.open(sys.argv[1]).crop(tuple(map(int, sys.argv[3:]))).save(sys.argv[2], optimize=True)",
        path.join(rawAssets, mode + ".png"), path.join(assets, mode + ".png"), ...crop.map(String),
      ], { stdio: "inherit" });
      process.on("error", reject);
      process.on("exit", code => code === 0 ? resolve() : reject(new Error("Screenshot crop failed")));
    });
    console.log(`Captured ${mode}`);
  }
} finally {
  await server.close();
}
