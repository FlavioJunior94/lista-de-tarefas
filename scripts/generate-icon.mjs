/* ============================================================
   scripts/generate-icon.mjs — gera os ícones do Android a
   partir do ícone original do app (assets/images/task.png).

   Roda automaticamente antes de `npx cap sync android`
   (hook "capacitor:sync:before" no package.json), inclusive
   no GitHub Actions. Ele cria a pasta resources/ com:
     - icon.png            ícone completo, fundo branco
     - icon-foreground.png desenho com margem (zona segura
                           do ícone adaptativo do Android)
     - icon-background.png fundo lavanda, combinando com o
                           desenho
   Depois o @capacitor/assets transforma isso nos tamanhos
   que o Android usa (mipmap-*), substituindo o ícone padrão
   do Capacitor.
   ============================================================ */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const ORIGEM = "assets/images/task.png";
const TAMANHO = 1024;

await mkdir("resources", { recursive: true });

// Ícone completo: desenho ampliado sobre fundo branco
// (o task.png tem transparência nas bordas).
await sharp(ORIGEM)
  .resize(TAMANHO, TAMANHO)
  .flatten({ background: "#ffffff" })
  .png()
  .toFile("resources/icon.png");

// Frente do ícone adaptativo: desenho a ~78% do tamanho,
// centralizado, para o Android não cortar as bordas ao
// aplicar máscaras redondas/quadradas.
const desenho = await sharp(ORIGEM).resize(800, 800).png().toBuffer();
await sharp({
  create: {
    width: TAMANHO,
    height: TAMANHO,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
})
  .composite([{ input: desenho, left: 112, top: 112 }])
  .png()
  .toFile("resources/icon-foreground.png");

// Fundo do ícone adaptativo: lavanda clara do próprio desenho.
await sharp({
  create: {
    width: TAMANHO,
    height: TAMANHO,
    channels: 3,
    background: { r: 230, g: 225, b: 251 },
  },
})
  .png()
  .toFile("resources/icon-background.png");

console.log("Ícones gerados em resources/ a partir de " + ORIGEM);
