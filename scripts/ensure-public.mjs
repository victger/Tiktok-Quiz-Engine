// Crée public/audio/amplitudes.json vide s'il manque, pour que le projet démarre sans audio.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const file = "public/audio/amplitudes.json";
if (!existsSync(file)) {
  mkdirSync("public/audio", { recursive: true });
  writeFileSync(file, '{"words":{}}');
  console.log("Pas d'audio généré : la vidéo sera muette.");
}
mkdirSync("public/media", { recursive: true });
