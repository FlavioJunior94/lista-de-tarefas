/* ============================================================
   scripts/prepare-www.mjs — monta a pasta www/ que o Capacitor
   empacota dentro do APK.

   Copia só os arquivos do aplicativo web (index.html e assets/),
   sem levar node_modules, documentação nem arquivos de build.

   Uso: npm run prepare:www
   ============================================================ */
import { cp, mkdir, rm } from "node:fs/promises";

const ORIGENS = ["index.html", "assets"];

await rm("www", { recursive: true, force: true });
await mkdir("www", { recursive: true });

for (const origem of ORIGENS) {
  await cp(origem, `www/${origem}`, { recursive: true });
}

console.log("www/ pronta para o Capacitor.");
