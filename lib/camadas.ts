// As 47 camadas que montam os sabores. Ordem de cada atlas = ordem desta lista; depois de mexer nela, rode "npm run atlas".
// lado: cm da imagem de um pedaço. qtd: pedaços em uma pizza de 35 cm.
// jeito: "solto" espalha pedaços, "tira" põe tiras paralelas, "po" cobre a pizza com punhados, sem peso ao cair.
type Peca = { id: string; nome: string; lado: number; qtd: number; jeito: "solto" | "tira" | "po" };
const p = <const I extends string>(id: I, nome: string, lado: number, qtd: number, jeito: Peca["jeito"] = "solto") => ({ id, nome, lado, qtd, jeito });

export const pecasSalgadas = [
  p("atum", "atum", 4, 34), p("cebola", "cebola", 5, 20), p("oregano", "orégano", 6, 16, "po"), p("calabresa", "calabresa", 4.8, 24),
  p("presunto", "presunto", 4.6, 18), p("ovo", "ovo", 5.4, 12), p("azeitona", "azeitona", 2.4, 22), p("calabresa-picada", "calabresa picada", 4, 34),
  p("presunto-picado", "presunto picado", 4, 30), p("ovo-picado", "ovo picado", 4, 26), p("catupiry", "Catupiry", 7.6, 30, "tira"), p("peito-de-peru", "peito de peru", 5, 17),
  p("bacon", "bacon", 3.6, 28), p("cream-cheese", "cream cheese", 7.6, 30, "tira"), p("parmesao", "parmesão", 5, 24, "po"), p("alho", "alho", 4, 26, "po"),
  p("cebola-crispy", "cebola crispy", 4, 34), p("peperone", "peperone", 4.4, 27), p("cogumelo", "cogumelo", 4, 22), p("lombo", "lombo", 5, 17),
  p("bacon-em-cubos", "bacon em cubos", 3.6, 28), p("frango", "frango", 4, 34), p("gorgonzola", "gorgonzola", 3.4, 22), p("provolone", "provolone", 5, 24, "po"),
  p("cheddar", "cheddar", 7.6, 30, "tira"), p("barbecue", "barbecue", 7.6, 30, "tira"), p("tomate", "tomate", 6, 11), p("manjericao", "manjericão", 4.8, 9),
  p("pimentao", "pimentão", 4.6, 17), p("sardinha", "sardinha", 6.6, 13),
] as const;
export const pecasDoces = [
  p("banana", "banana", 4, 32), p("chocolate-branco", "chocolate branco", 7.6, 30, "tira"), p("doce-de-leite", "doce de leite", 7.6, 30, "tira"), p("pacoca", "paçoca", 5, 26, "po"),
  p("calda-de-morango", "calda de morango", 7.6, 30, "tira"), p("canela", "canela com açúcar", 6, 24, "po"), p("chocolate-ao-leite", "chocolate ao leite", 7.6, 30, "tira"), p("ninho", "Ninho em pó", 6.6, 26, "po"),
  p("morango", "morango", 4, 30), p("amendoim", "amendoim", 4, 28), p("oreo", "Oreo", 4.4, 22), p("ovomaltine", "Ovomaltine", 5, 28, "po"),
  p("goiabada", "goiabada", 3.8, 26), p("coco", "coco", 5, 30, "po"), p("confete", "confete", 4, 28),
] as const;

export type PecaId = (typeof pecasSalgadas)[number]["id"] | (typeof pecasDoces)[number]["id"];
export type CamadaId = "molho" | "mucarela" | PecaId;
export const VARIANTES = 4, COLUNAS = 11;

const todas = [...pecasSalgadas, ...pecasDoces];
const mapa = new Map(todas.map((x) => [x.id as string, x]));
export const pecaDe = (id: PecaId) => mapa.get(id)!;
export const nomeDaCamada = (id: CamadaId) => (id === "molho" ? "molho" : id === "mucarela" ? "muçarela" : pecaDe(id).nome);
// atlas 0 = salgadas, 1 = doces; indice = primeira célula do pedaço
export const celulaDe = (id: PecaId) => {
  const s = pecasSalgadas.findIndex((x) => x.id === id);
  return s >= 0 ? { atlas: 0, indice: s * VARIANTES } : { atlas: 1, indice: pecasDoces.findIndex((x) => x.id === id) * VARIANTES };
};

// Quando o creme é a primeira camada, ele cobre a massa inteira em vez de virar tira.
export const cremes: Partial<Record<CamadaId, [number, number, number]>> = {
  "chocolate-ao-leite": [0.115, 0.042, 0.017], "chocolate-branco": [0.86, 0.74, 0.5], "doce-de-leite": [0.52, 0.235, 0.06],
  catupiry: [0.9, 0.8, 0.58], "cream-cheese": [0.93, 0.89, 0.8],
};
export function receita(camadas: CamadaId[]) {
  const creme = cremes[camadas[0]];
  return { molho: camadas.includes("molho"), queijo: camadas.includes("mucarela"), creme, pecas: camadas.filter((c, i): c is PecaId => c !== "molho" && c !== "mucarela" && !(i === 0 && creme)) };
}
