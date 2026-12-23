// Cor dos quadros do Blender: brilho das lâmpadas na loja e, na bancada, o caminho até a cor da bancada ao vivo.
import sharp from "sharp";
export const suave = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

export const naLoja = async (img) => {
  const { width } = await sharp(img).metadata(), brilho = await sharp(img).linear(6, -1330).blur(width / 50).linear(0.5, 0).toBuffer();
  return sharp(await sharp(img).composite([{ input: brilho, blend: "screen" }]).png({ compressionLevel: 1 }).toBuffer());
};

// Leva a cor do Blender à da bancada de lib/cena.ts. Ganho e base por cor, mais um campo de luz suave (x, y, x², y², xy), medidos entre o último quadro das mãos e a bancada ao vivo
const VIVA = {
  retrato: { g: [1.285, 1.264, 1.183], o: [-32.5, -35.5, -29.5], luz: [0.024, -0.294, -0.393, -0.664, -0.029] },
  paisagem: { g: [1.216, 1.199, 1.12], o: [-15, -20.1, -15.9], luz: [-0.169, 0.004, -0.783, -0.513, 0.098] },
}, ANTES = [1.04, 1, 0.93], GRAO = 0.85;   // o grão da pedra fica mais macio na bancada ao vivo do que no Blender
// k: de 0 (como saiu do Blender) a 1 (igual à bancada ao vivo). claro: ganho por cor na entrada da cena, para o papel não mudar de tom no corte
export const naBancada = async (img, nome, k, claro = ANTES) => {
  const { data, info: { width: w, height: h } } = await sharp(img).raw().toBuffer({ resolveWithObject: true }), { g, o, luz } = VIVA[nome];
  const liso = await sharp(img).blur(w / (nome === "retrato" ? 200 : 480)).raw().toBuffer(), d = 1 + (GRAO - 1) * k;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x / w - 0.5, Y = y / h - 0.5, b = 1 + k * (luz[0] * X + luz[1] * Y + luz[2] * X * X + luz[3] * Y * Y + luz[4] * X * Y), i = (y * w + x) * 3;
    for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, Math.max(0, (liso[i + c] * (claro[c] + (g[c] - claro[c]) * k) + o[c] * k + (data[i + c] - liso[i + c]) * d) * b));
  }
  return sharp(data, { raw: { width: w, height: h, channels: 3 } });
};
export const ANTES_DA_BANCADA = ANTES;
