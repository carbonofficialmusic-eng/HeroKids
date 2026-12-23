import path from "node:path";
import { existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { cwd: appDir, stdio: "inherit", env, shell: process.platform === "win32" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed (${result.status ?? result.signal})`);
}

try {
  run("pnpm", ["run", "build"], { ...process.env, PORT: "20042", BASE_PATH: "/" });
  // "sync android" only: the iOS project is never touched.
  const assets = path.join(appDir, "android/app/src/main/assets/public");
  rmSync(assets, { recursive: true, force: true });
  run("pnpm", ["exec", "cap", "sync", "android"]);
  // Skin media loads online (as on iOS); bundling it would exceed Play's size limit.
  for (const category of ["avatars", "backgrounds", "minigames"]) {
    rmSync(path.join(assets, "skins", category), { recursive: true, force: true });
  }
  for (const file of ["android/app/google-services.json", "android/keystore.properties"]) {
    if (!existsSync(path.join(appDir, file))) console.warn(`Missing ${file} (needed for a release build, see android/README.md).`);
  }
  console.log("Android prepared.");
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
