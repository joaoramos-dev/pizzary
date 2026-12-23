// Guarda o mapa de movimento entre os quadros da rolagem numa imagem só. Uso: node cena-loja/fluxo.mjs <pasta com fluxo-*.bin> <retrato|paisagem> [fechada]
// Com "fechada", é o da loja fechada: 60 quadros, um mapa só para o dia e a madrugada, que usam a mesma câmera.
// Cada quadro vira um ladrilho: vermelho é o deslocamento para o lado, verde é para baixo. 128 é parado; a escala está em lib/quadros.ts.
import sharp from "sharp";
import { readFile } from "node:fs/promises";
const [, , de, nome, fechada] = process.argv, ESCALA = 0.06, COLUNAS = 12, PARES = fechada ? 59 : 149;
const [w, h] = nome === "retrato" ? [120, 240] : [240, 135], linhas = Math.ceil(PARES / COLUNAS), W = w * COLUNAS, H = h * linhas;
const b = await readFile(`${de}/fluxo-${nome}.bin`), f = new Float32Array(b.buffer, b.byteOffset, b.length / 4), px = Buffer.alloc(W * H * 3, 128);
let fora = 0, maior = 0;
for (let q = 0; q < PARES; q++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const i = ((q * h + y) * w + x) * 2, o = ((((q / COLUNAS) | 0) * h + y) * W + (q % COLUNAS) * w + x) * 3;
  for (let e = 0; e < 2; e++) { const v = f[i + e]; maior = Math.max(maior, Math.abs(v)); if (Math.abs(v) > ESCALA) fora++; px[o + e] = 128 + Math.round(Math.max(-1, Math.min(1, v / ESCALA)) * 127); }
}
const r = await sharp(px, { raw: { width: W, height: H, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(`public/filme/${fechada ? `fechada-${nome}` : `${nome}/fluxo`}.webp`);
console.log(nome, `${W}x${H}`, (r.size / 1e6).toFixed(2), "MB, maior", maior.toFixed(4), "cortados", (100 * fora / f.length).toFixed(3) + "%");
