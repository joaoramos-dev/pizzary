// Transforma os PNG do Blender nos quadros da rolagem. Uso: node cena-loja/quadros.mjs <pasta dos png> <retrato|paisagem> <qualidade>
import sharp from "sharp";
import { mkdir, readdir, stat } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { naLoja } from "./cor.mjs";
const [, , de, nome, q = "64"] = process.argv, para = `public/filme/${nome}`;
await mkdir(para, { recursive: true });
const fila = (await readdir(de)).filter((f) => /^\d{3}\.png$/.test(f)).sort(); let bytes = 0; const total = fila.length;
sharp.concurrency(1);
const vaga = async () => { for (let f; (f = fila.shift()); ) {
  const saida = `${para}/${f.replace("png", "webp")}`;
  await (await naLoja(await sharp(`${de}/${f}`).removeAlpha().toBuffer())).webp({ quality: Number(q), effort: 6, smartSubsample: true }).toFile(saida);
  const { size } = await stat(saida); bytes += size;
} };
await Promise.all(Array.from({ length: Math.max(2, availableParallelism() - 4) }, vaga));
console.log(nome, total, "quadros,", (bytes / 1e6).toFixed(2), "MB");
