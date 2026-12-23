// Junta fotos/ e relevos nos dois atlas da cena, na ordem de lib/camadas.ts. Uso: npm run atlas
import sharp from "sharp";
import { existsSync } from "node:fs";
import { COLUNAS, VARIANTES, pecasDoces, pecasSalgadas } from "../lib/camadas.ts";
const juntar = async (lista, cel, pasta, ext, canais, saida, op) => {
  const pecas = [], linhas = Math.ceil((lista.length * VARIANTES) / COLUNAS), folga = cel > 100 ? 3 : 1;
  for (const [i, { id }] of lista.entries()) for (let v = 0; v < VARIANTES; v++) {
    const arq = `${pasta}/${id}-${v}.${ext}`, c = i * VARIANTES + v;
    if (!existsSync(arq)) throw new Error("falta " + arq);
    pecas.push({ input: await sharp(arq).resize(cel - folga * 2, cel - folga * 2).toBuffer(), left: (c % COLUNAS) * cel + folga, top: Math.floor(c / COLUNAS) * cel + folga });
  }
  await sharp({ create: { width: cel * COLUNAS, height: cel * linhas, channels: canais, background: canais === 4 ? "#0000" : "#000" } })
    .composite(pecas).webp(op).toFile(saida);
};
const canal = (n) => sharp(`scripts/alturas/${n}.png`).resize(512, 512).greyscale().raw().toBuffer();
const base = async () => {
  const [a, b, c, d] = await Promise.all(["massa", "molho", "queijo", "assada"].map(canal));
  const rgb = Buffer.alloc(512 * 512 * 3), as = Buffer.alloc(512 * 512 * 3);
  for (let i = 0; i < 512 * 512; i++) { rgb[i * 3] = a[i]; rgb[i * 3 + 1] = b[i]; rgb[i * 3 + 2] = c[i]; as.fill(d[i], i * 3, i * 3 + 3); }
  const r = { raw: { width: 512, height: 512, channels: 3 } };
  await sharp(rgb, r).webp({ nearLossless: true, quality: 40, effort: 6 }).toFile("public/img/relevo-crua.webp");
  await sharp(as, r).webp({ nearLossless: true, quality: 40, effort: 6 }).toFile("public/img/relevo-assada.webp");
};
await Promise.all([
  ...[["salgado", pecasSalgadas], ["doce", pecasDoces]].flatMap(([n, l]) => [
    juntar(l, 184, "fotos", "webp", 4, `public/img/atlas-${n}.webp`, { quality: 76, alphaQuality: 80, effort: 6 }),
    juntar(l, 48, "scripts/alturas", "png", 3, `public/img/atlas-${n}-relevo.webp`, { quality: 88 }),
  ]),
  base(),
]);
