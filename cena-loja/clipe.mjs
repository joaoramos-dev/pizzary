// Transforma os PNG de uma cena em tempo real em vídeo. Uso: node cena-loja/clipe.mjs <pasta dos png> <retrato|paisagem> <maos|entrega> [crf]
// A pasta "cor", dentro da dos png, guarda os quadros já com a cor final. Na entrega, sai também a foto do último quadro.
import sharp from "sharp";
import { spawnSync } from "node:child_process";
import { mkdir, readdir } from "node:fs/promises";
import { statSync } from "node:fs";
import { availableParallelism } from "node:os";
import { ANTES_DA_BANCADA, naBancada, naLoja, suave } from "./cor.mjs";
const [, , de, nome, cena, crf = "24"] = process.argv, para = `public/filme/${cena}-${nome}`, CORTE = 69, FIM = 164;
const quadros = (await readdir(de)).filter((f) => /^\d{3}\.png$/.test(f)).sort(), fila = [...quadros]; sharp.concurrency(1);
let entrada = de;
if (cena === "maos") {
  await mkdir((entrada = `${de}/cor`), { recursive: true });
  // no corte, o papel cobre a lente: o ganho da cena nova parte do que deixa o papel com o mesmo tom e assenta em pouco mais de 1 s
  const meio = async (img) => { const m = await sharp(img).metadata(); return (await sharp(await sharp(img).extract({ left: Math.round(m.width * 0.35), top: Math.round(m.height * 0.4), width: Math.round(m.width * 0.25), height: Math.round(m.height * 0.2) }).toBuffer()).stats()).channels.map((c) => c.mean); };
  const le = (n) => sharp(`${de}/${String(n).padStart(3, "0")}.png`).removeAlpha().png().toBuffer(), papel = await meio(await (await naLoja(await le(CORTE - 1))).png().toBuffer()), cru = await meio(await le(CORTE)), corte = papel.map((v, c) => v / cru[c]);
  const claro = (n) => corte.map((v, c) => v + (ANTES_DA_BANCADA[c] - v) * suave((n - CORTE) / 36));
  const vaga = async () => { for (let f; (f = fila.shift()); ) {
    const n = parseInt(f), img = await sharp(`${de}/${f}`).removeAlpha().toBuffer();
    // na bancada, a cor chega à do site antes de o papel parar
    await (n < CORTE ? await naLoja(img) : await naBancada(img, nome, suave((n - CORTE - 15) / (FIM - 15 - CORTE - 15)), claro(n))).png({ compressionLevel: 1 }).toFile(`${entrada}/${f}`);
  } };
  await Promise.all(Array.from({ length: Math.max(2, availableParallelism() - 4) }, vaga));
}
const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-framerate", "30", "-i", `${entrada}/%03d.png`, "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "veryslow", "-crf", crf, "-tune", "film",
  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", "-an", `${para}.mp4`], { stdio: "inherit" });
if (r.status !== 0) process.exit(1);
if (cena === "entrega") await sharp(`${de}/${quadros.at(-1)}`).removeAlpha().webp({ quality: 80, effort: 6 }).toFile(`${para}.webp`);
console.log(`${para}.mp4`, quadros.length, "quadros,", (statSync(`${para}.mp4`).size / 1e3).toFixed(0), "KB");
