import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const ORIGEM = "assets/images/task.png";
const TAMANHO = 1024;

await mkdir("resources", { recursive: true });

await sharp(ORIGEM)
  .resize(TAMANHO, TAMANHO)
  .flatten({ background: "#ffffff" })
  .png()
  .toFile("resources/icon.png");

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
