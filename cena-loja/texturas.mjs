// Artes usadas pela loja no Blender: azulejo, placa, papel do pedido e cardápio da porta. Uso: node cena-loja/texturas.mjs
import sharp from "sharp";
const D = new URL("./tex/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const O = "#8f6d40", E = "#2a2a2c", C = "#cdc7b8", M = "#635849";
// oito desenhos de ladrilho, 100x100, simétricos nos quatro cantos
const q = (s) => [0, 90, 180, 270].map((a) => `<g transform="rotate(${a} 50 50)">${s}</g>`).join("");
const motivos = [
  `<rect width="100" height="100" fill="${C}"/>` + q(`<path d="M50 50C35 35 35 15 50 4C65 15 65 35 50 50Z" fill="${E}"/><path d="M50 40C44 32 44 22 50 14C56 22 56 32 50 40Z" fill="${O}"/><path d="M0 0H28A28 28 0 0 1 0 28Z" fill="${O}"/><path d="M0 0H16A16 16 0 0 1 0 16Z" fill="${C}"/>`),
  `<rect width="100" height="100" fill="${E}"/><path d="M50 4 96 50 50 96 4 50Z" fill="${C}"/><path d="M50 16 84 50 50 84 16 50Z" fill="${O}"/><path d="M50 28 72 50 50 72 28 50Z" fill="${C}"/><circle cx="50" cy="50" r="9" fill="${E}"/>` + q(`<path d="M0 0H18L0 18Z" fill="${O}"/>`),
  `<rect width="100" height="100" fill="${O}"/><circle cx="50" cy="50" r="44" fill="${C}"/><circle cx="50" cy="50" r="36" fill="${E}"/>` + q(`<path d="M50 50 42 22 50 16 58 22Z" fill="${C}"/><circle cx="70" cy="30" r="5" fill="${O}"/>`) + `<circle cx="50" cy="50" r="8" fill="${O}"/>`,
  `<rect width="100" height="100" fill="${C}"/>` + q(`<path d="M0 50A50 50 0 0 1 50 0V12A38 38 0 0 0 12 50Z" fill="${M}"/><path d="M50 50 50 24 60 34 76 24 66 40 76 50Z" fill="${E}"/>`) + `<circle cx="50" cy="50" r="7" fill="${O}"/>`,
  `<rect width="100" height="100" fill="${M}"/>` + q(`<path d="M50 50 20 40 8 8 40 20Z" fill="${C}"/><path d="M50 46 28 38 20 20 38 28Z" fill="${E}"/><path d="M42 0H58L50 22Z" fill="${O}"/>`),
  `<rect width="100" height="100" fill="${C}"/>` + q(`<rect x="0" y="0" width="100" height="9" fill="${E}"/><path d="M50 50 38 14H62Z" fill="${O}"/><path d="M14 14H34L14 34Z" fill="${E}"/>`) + `<rect x="42" y="42" width="16" height="16" fill="${E}" transform="rotate(45 50 50)"/>`,
  `<rect width="100" height="100" fill="${E}"/>` + q(`<circle cx="0" cy="0" r="46" fill="${C}"/><circle cx="0" cy="0" r="35" fill="${O}"/><circle cx="0" cy="0" r="22" fill="${C}"/><circle cx="0" cy="0" r="10" fill="${E}"/>`) + `<path d="M50 36 64 50 50 64 36 50Z" fill="${O}"/>`,
  `<rect width="100" height="100" fill="${O}"/>` + q(`<path d="M50 50 50 6 66 34Z" fill="${E}"/><path d="M50 50 50 6 34 34Z" fill="${C}"/><path d="M6 6 30 12 12 30Z" fill="${E}"/>`),
];
let s = 7; const ale = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const N = 12; let mos = "";
for (let y = 0, ant = []; y < N; y++) for (let x = 0; x < N; x++) {
  let k; do k = Math.floor(ale() * 8); while (k === ant[x] || k === ant.at(-1)); ant[x] = k;
  mos += `<g transform="translate(${x * 100} ${y * 100})"><svg width="100" height="100" viewBox="0 0 100 100">${motivos[k]}</svg><rect width="100" height="100" fill="#000" opacity="${(ale() * 0.16).toFixed(2)}"/><rect x="0.8" y="0.8" width="98.4" height="98.4" fill="none" stroke="#8f887b" stroke-width="1.8"/></g>`;
}
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="2400" viewBox="0 0 1200 1200">${mos}</svg>`)).png().toFile(D + "azulejo.png");

// PROVISÓRIA: imita a placa da foto até chegar a arte original
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2720" height="624" viewBox="0 0 1360 312">
<rect width="1360" height="312" fill="#f4f5f2"/>
<g font-family="Arial" font-weight="700"><g transform="translate(176 212) scale(1.2 1)"><text font-size="150" letter-spacing="-3" fill="#0c0c0c" stroke="#0c0c0c" stroke-width="4">Pizz</text><text x="296" font-size="150" letter-spacing="-3" fill="#c8141c" stroke="#c8141c" stroke-width="4">Ary</text></g>
<rect x="296" y="92" width="260" height="8" fill="#0c0c0c"/><path d="M632 92H806V118H798V100H632Z" fill="#17693a"/><path d="M168 98H176V238H720V246H168Z" fill="#c8141c"/>
<g fill="#222"><rect x="900" y="166" width="128" height="4"/><rect x="1108" y="166" width="128" height="4"/></g>
<path d="M1050 134 1092 150 1058 188Z" fill="#c8141c"/><path d="M1048 130 1096 148" stroke="#8c3a14" stroke-width="7"/>
<circle cx="932" cy="216" r="16" fill="none" stroke="#111" stroke-width="5"/><path d="M918 234 922 220 932 230Z" fill="#111"/><path d="M925 209q3 12 14 15" stroke="#111" stroke-width="5" fill="none"/>
<text x="958" y="232" font-size="45" letter-spacing="0.5" fill="#111">97009-2363</text></g></svg>`)).png().toFile(D + "placa.png");

const linha = (y, r) => `<text x="40" y="${y}" font-size="40" font-weight="700">${r}</text><rect x="40" y="${y + 74}" width="560" height="4"/>`;
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="2880" viewBox="0 0 640 1440"><rect width="640" height="1440" fill="#fbfbf9"/>
<g font-family="Arial" fill="#1a1a1a"><text x="36" y="150" font-size="112" font-weight="900" letter-spacing="-4">Pedido</text><rect x="40" y="200" width="560" height="8"/>
${linha(300, "Tamanho")}${linha(470, "Sabor")}${linha(640, "Outro sabor")}<rect x="40" y="820" width="560" height="8"/><text x="40" y="900" font-size="56" font-weight="900">Total</text></g></svg>`)).png().toFile(D + "papel.png");

// bancada vista de cima: as mesmas contas de granito e farinha de lib/cena.ts, para a troca do filme pela cena ao vivo não aparecer. 270 x 180 cm, meio da massa em (130, 45) a partir do alto
{
  const g = await sharp(D + "../../public/img/granito.webp").removeAlpha().raw().toBuffer({ resolveWithObject: true }), { width: gw, height: gh } = g.info;
  const L = 3240, A = 2160, fr = (x) => x - Math.floor(x), lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  const F = Math.fround, h21 = (x, y) => { const a = F(fr(F(F(x) * F(123.34)))), b = F(fr(F(F(y) * F(456.21)))), d = F(F(a * F(a + F(45.32))) + F(b * F(b + F(45.32)))); return fr(F(F(a + d) * F(b + d))); }; // precisão simples, como na placa de vídeo
  const ru = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const m = (a, b, k) => a + (b - a) * k; return m(m(h21(i, j), h21(i + 1, j), u), m(h21(i, j + 1), h21(i + 1, j + 1), u), v); };
  const fbm = (x, y) => { let a = 0.5, s = 0; for (let i = 0; i < 4; i++) { s += a * ru(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 7.1; a *= 0.5; } return s / 0.94; };
  const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, px = Buffer.alloc(L * A * 3), farinha = [0.8, 0.77, 0.71];
  for (let j = 0; j < A; j++) for (let i = 0; i < L; i++) {
    const x = (i / L) * 270 - 130, z = (j / A) * 180 - 45, xm = ((((x + 26) % 52) + 52) % 52) - 26, r = Math.abs(x) < 26 ? Math.hypot(x, z) : Math.hypot(xm, z);
    const f = fbm(x * 0.16 + 3, z * 0.16 + 3) * 0.75 + fbm(x * 1.7, z * 1.7) * 0.35, po = ss(0.6, 1.05, f + 0.34 - ss(10, 38, r) * 0.5) * 0.72;
    const gx = Math.floor(fr(x / 46) * gw), gy = Math.min(gh - 1, Math.floor(fr(z / 46) * gh));
    for (let c = 0; c < 3; c++) { const b = lin(g.data[(gy * gw + gx) * 3 + c] / 255) ** 1.5 * 0.62; px[(j * L + i) * 3 + c] = Math.round(255 * srgb(b + (farinha[c] - b) * po)); }
  }
  await sharp(px, { raw: { width: L, height: A, channels: 3 } }).png().toFile(D + "bancada.png");
}
// PROVISÓRIA, como a placa: tampa da caixa de pizza
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1760" height="1760" viewBox="0 0 880 880"><rect width="880" height="880" fill="#e9e4d8"/>
<g font-family="Arial" font-weight="700"><g transform="translate(440 450) scale(1.2 1)"><text text-anchor="middle" font-size="186" letter-spacing="-4" fill="#141210" stroke="#141210" stroke-width="4">Pizz<tspan fill="#b8141a" stroke="#b8141a">Ary</tspan></text></g>
<rect x="118" y="502" width="416" height="12" fill="#1c5f38"/><rect x="546" y="502" width="216" height="12" fill="#b8141a"/><text x="118" y="592" font-size="54" letter-spacing="1" fill="#141210">97009-2363</text></g></svg>`)).png().toFile(D + "tampa.png");
// cardápio colado na porta de aço, na loja fechada. Os nomes vêm de lib/cardapio.ts; o visual é o mesmo do papel do site, que se abre por cima dele
{
  const { salgadas, doces } = await import("../lib/cardapio.ts"), x2 = 640, L = 33;
  const colunas = (lista, y) => { const meio = Math.ceil(lista.length / 2); return lista.map((s, i) => `<text x="${i < meio ? 70 : x2}" y="${y + (i % meio) * L}" font-size="25" font-weight="700" letter-spacing="-.3">${s.nome}</text>`).join(""); };
  const y1 = 330, y2 = y1 + Math.ceil(salgadas.length / 2) * L + 90;
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1860" height="2631" viewBox="0 0 1240 1754"><rect width="1240" height="1754" fill="#f4f4f1"/>
<g font-family="Arial" fill="#0c0c0c"><text x="64" y="176" font-size="138" font-weight="900" letter-spacing="-5">Cardápio</text><g font-weight="700" font-size="60" letter-spacing="-1"><text x="932" y="170">Pizz<tspan fill="#c8141c">Ary</tspan></text></g>
<rect x="70" y="214" width="1100" height="12"/><text x="70" y="${y1 - 46}" font-size="36" font-weight="900">Salgadas</text>${colunas(salgadas, y1)}
<rect x="70" y="${y2 - 100}" width="1100" height="5"/><text x="70" y="${y2 - 46}" font-size="36" font-weight="900">Doces</text>${colunas(doces, y2)}</g></svg>`)).png().toFile(D + "cardapio.png");
}
