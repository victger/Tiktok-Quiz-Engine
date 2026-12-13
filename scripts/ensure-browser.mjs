// Installe le navigateur de rendu de Remotion (Chrome Headless Shell).
// Remotion sait le faire seul, mais sous Node 24+ sa décompression (extract-zip)
// s'arrête en silence : le rendu quitte sans erreur et sans vidéo.
// On télécharge et décompresse donc nous-mêmes, au même endroit que Remotion.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const platform =
  os.platform() === "win32" && os.arch() === "x64"
    ? "win64"
    : os.platform() === "darwin"
      ? os.arch() === "arm64"
        ? "mac-arm64"
        : "mac-x64"
      : null;

// Linux : Remotion utilise d'autres binaires, on le laisse faire.
if (!platform) process.exit(0);

const require = createRequire(import.meta.url);
const rendererDist = path.dirname(require.resolve("@remotion/renderer"));
const { TESTED_VERSION } = require(path.join(rendererDist, "browser/get-chrome-download-url.js"));

const folder = path.resolve("node_modules/.remotion/chrome-headless-shell");
const versionFile = path.join(folder, "VERSION");
const exe = path.join(
  folder,
  platform,
  `chrome-headless-shell-${platform}`,
  platform === "win64" ? "chrome-headless-shell.exe" : "chrome-headless-shell",
);

const installed =
  fs.existsSync(exe) &&
  fs.existsSync(versionFile) &&
  fs.readFileSync(versionFile, "utf-8").trim() === TESTED_VERSION;
if (installed) process.exit(0);

const url = `https://storage.googleapis.com/chrome-for-testing-public/${TESTED_VERSION}/${platform}/chrome-headless-shell-${platform}.zip`;
console.log(`Installation du navigateur de rendu (${TESTED_VERSION}, ~110 Mo)…`);

fs.rmSync(path.join(folder, platform), { recursive: true, force: true });
fs.mkdirSync(path.join(folder, platform), { recursive: true });

const res = await fetch(url);
if (!res.ok) throw new Error(`Téléchargement impossible (${res.status}) : ${url}`);
const zip = path.join(folder, `chrome-headless-shell-${platform}.zip`);
fs.writeFileSync(zip, Buffer.from(await res.arrayBuffer()));

// tar (bsdtar) sait lire les zip, et il est fourni avec Windows 10+ et macOS.
// Sous Windows on prend celui du système : celui de Git Bash ne lit pas les zip.
const tar =
  platform === "win64" ? path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe") : "tar";
execFileSync(tar, ["-xf", zip, "-C", path.join(folder, platform)], { stdio: "inherit" });
fs.rmSync(zip);
if (platform !== "win64") fs.chmodSync(exe, 0o755);
fs.writeFileSync(versionFile, TESTED_VERSION);
console.log("Navigateur de rendu installé.");
