import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT = path.resolve(__dirname, "..");
const QUIZ_FILE = path.join(ROOT, "quiz.json");
const PUBLIC_DIR = path.join(ROOT, "public");
const MEDIA_DIR = path.join(PUBLIC_DIR, "media");

function listPublicFiles(dir = PUBLIC_DIR, prefix = ""): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? listPublicFiles(path.join(dir, e.name), `${prefix}${e.name}/`)
      : [`${prefix}${e.name}`],
  );
}

function readBody(req: NodeJS.ReadableStream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

// API locale : lire/enregistrer quiz.json, lister et téléverser les images.
const quizApi = (): Plugin => ({
  name: "quiz-api",
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const url = new URL(req.url ?? "", "http://localhost");
      const send = (status: number, body: unknown) => {
        res.statusCode = status;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(body));
      };
      try {
        if (url.pathname === "/api/quiz" && req.method === "GET") {
          return send(200, JSON.parse(fs.readFileSync(QUIZ_FILE, "utf8")));
        }
        if (url.pathname === "/api/quiz" && req.method === "POST") {
          const quiz = JSON.parse((await readBody(req)).toString("utf8"));
          fs.writeFileSync(QUIZ_FILE, JSON.stringify(quiz, null, 2) + "\n");
          return send(200, { ok: true });
        }
        if (url.pathname === "/api/files" && req.method === "GET") {
          return send(200, listPublicFiles());
        }
        if (url.pathname === "/api/render" && req.method === "POST") {
          const out = "out/quiz.mp4";
          const started = Date.now();
          const code = await new Promise<number>((resolve) => {
            const p = spawn("npm run render", { cwd: ROOT, shell: true, stdio: "inherit" });
            p.on("close", (c) => resolve(c ?? 1));
          });
          // Remotion peut quitter avec le code 0 sans rien produire : on vérifie le fichier.
          const outFile = path.join(ROOT, out);
          const produced = fs.existsSync(outFile) && fs.statSync(outFile).mtimeMs >= started;
          return code === 0 && produced ? send(200, { path: out }) : send(500, { error: "Le rendu a échoué (voir le terminal)" });
        }
        if (url.pathname === "/api/upload" && req.method === "POST") {
          const raw = path.basename(url.searchParams.get("name") ?? "image");
          const ext = path.extname(raw).toLowerCase();
          if (![".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"].includes(ext)) {
            return send(400, { error: "Format d'image non pris en charge" });
          }
          const base = path.basename(raw, ext).toLowerCase().normalize("NFD")
            .replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "image";
          fs.mkdirSync(MEDIA_DIR, { recursive: true });
          let name = `${base}${ext}`;
          for (let i = 2; fs.existsSync(path.join(MEDIA_DIR, name)); i++) name = `${base}_${i}${ext}`;
          fs.writeFileSync(path.join(MEDIA_DIR, name), await readBody(req));
          return send(200, { path: `media/${name}` });
        }
      } catch (e) {
        return send(500, { error: String(e) });
      }
      next();
    });
  },
});

export default defineConfig({
  root: __dirname,
  publicDir: PUBLIC_DIR,
  plugins: [react(), quizApi()],
  server: { port: 3100, fs: { allow: [ROOT] } },
});
