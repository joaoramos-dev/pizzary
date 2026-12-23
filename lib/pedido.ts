import { REGRA_DO_MEIO, saborDe, tamanhos, type Horario, type Sabor, type TamanhoId } from "./cardapio.ts";
import { nomeDaCamada } from "./camadas.ts";

export type Lado = 0 | 1; // 0 = pizza inteira ou metade esquerda, 1 = metade direita
export type Pizza = { id: number; tamanho: TamanhoId | null; meio: boolean; sabores: [string | null, string | null] };
export type Dados = {
  modo: "entrega" | "retirada";
  nome: string; telefone: string;
  rua: string; numero: string; bairro: string; complemento: string;
  pagamento: "cartao" | "pix" | "dinheiro";
  troco: string; obs: string;
};
export type Erros = Partial<Record<keyof Dados, string>>;

export const dadosVazios: Dados = {
  modo: "entrega", nome: "", telefone: "", rua: "", numero: "", bairro: "", complemento: "",
  pagamento: "cartao", troco: "", obs: "",
};
export const nova = (id: number): Pizza => ({ id, tamanho: null, meio: false, sabores: [null, null] });

export const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " ");

export const tamanhoDe = (id: TamanhoId) => tamanhos.find((t) => t.id === id)!;
export const pronta = (p: Pizza) => !!p.tamanho && !!p.sabores[0] && (!p.meio || !!p.sabores[1]);

export function precoPizza(p: Pizza, regra = REGRA_DO_MEIO) {
  if (!p.tamanho) return 0;
  const extras = p.sabores.flatMap((s) => (s ? [saborDe(s).extra ?? 0] : []));
  const extra = !extras.length ? 0 : regra === "media" ? Math.round(extras.reduce((a, b) => a + b, 0) / extras.length) : Math.max(...extras);
  return tamanhoDe(p.tamanho).preco + extra;
}
export const total = (ps: Pizza[]) => ps.reduce((t, p) => t + precoPizza(p), 0);

export function mudarDivisao(p: Pizza, meio: boolean): Pizza {
  return meio === p.meio ? p : { ...p, meio, sabores: meio ? [p.sabores[0], null] : [p.sabores[0] ?? p.sabores[1], null] };
}
export function porSabor(p: Pizza, lado: Lado, sabor: string): Pizza {
  const s: Pizza["sabores"] = [...p.sabores];
  s[p.meio ? lado : 0] = sabor;
  return { ...p, sabores: s };
}

export function descricao(p: Pizza): string[] {
  const nome = (s: string | null) => (s ? saborDe(s).nome : "escolher");
  return p.meio ? [`Metade ${nome(p.sabores[0])}`, `Metade ${nome(p.sabores[1])}`] : p.sabores[0] ? [nome(p.sabores[0])] : [];
}
export const composicao = (s: Sabor) => {
  const n = s.camadas.map(nomeDaCamada), t = n.length > 1 ? `${n.slice(0, -1).join(", ")} e ${n.at(-1)}` : n[0];
  return t[0].toUpperCase() + t.slice(1);
};

const limpo = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Todas as palavras precisam aparecer no nome, nos ingredientes ou na descrição. Quem tem a busca no nome vem primeiro.
export function buscar(lista: Sabor[], texto: string) {
  const palavras = limpo(texto).replace(/mussarela/g, "mucarela").split(/\s+/).filter(Boolean);
  if (!palavras.length) return lista;
  const noNome = (s: Sabor) => palavras.every((w) => limpo(s.nome).includes(w));
  const r = lista.filter((s) => { const t = limpo(`${s.nome} ${composicao(s)} ${s.descricao}`); return palavras.every((w) => t.includes(w)); });
  return [...r.filter(noNome), ...r.filter((s) => !noNome(s))];
}

// Vale a hora do Rio, não a do aparelho do cliente nem a do servidor.
const relogio = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
export function noRio(agora: Date) {
  const p = Object.fromEntries(relogio.formatToParts(agora).map((x) => [x.type, x.value]));
  return { dia: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), hora: Number(p.hour) + Number(p.minute) / 60 + Number(p.second) / 3600 };
}
/** "14:00" vira o tanto que falta para essa hora, em milissegundos. Em "npm run dev", ?hora=14:00 no endereço mostra a loja como ela estaria */
export function desvioDe(hora: unknown) {
  const m = typeof hora === "string" && /^(\d{1,2}):(\d{2})$/.exec(hora);
  return m ? Math.round((Number(m[1]) + Number(m[2]) / 60 - noRio(new Date()).hora) * 3600e3) : 0;
}
/** o que o cliente encontra ao chegar: a loja aberta, ou fechada com luz do dia ou de madrugada */
export type Modo = "aberta" | "dia" | "madrugada";
export function modoDe(h: Horario | null, agora: Date): Modo {
  if (!abreEm(h, agora)) return "aberta";
  const { hora } = noRio(agora); return hora >= 6 && hora < 18 ? "dia" : "madrugada";
}

// Diz quando abre, ou null se está aberta agora.
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export function abreEm(h: Horario | null, agora: Date): string | null {
  if (!h) return null;
  const { dia: d, hora } = noRio(agora), hoje = h[d], ontem = h[(d + 6) % 7];
  if ((hoje && hora >= hoje[0] && hora < hoje[1]) || (ontem && hora + 24 < ontem[1])) return null;
  for (let i = 0; i < 8; i++) {
    const x = h[(d + i) % 7];
    if (x && (i > 0 || hora < x[0])) return `${i === 0 ? "hoje" : i === 1 ? "amanhã" : DIAS[(d + i) % 7]} às ${Math.floor(x[0])}h${x[0] % 1 ? String(Math.round((x[0] % 1) * 60)).padStart(2, "0") : ""}`;
  }
  return "em outro dia";
}

const digitos = (s: string) => s.replace(/\D/g, "");
export const centavosDe = (s: string) => {
  const limpo = s.replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  return limpo ? Math.round(Number(limpo) * 100) : 0;
};

export function validar(d: Dados, valor: number): Erros {
  const e: Erros = {};
  if (d.nome.trim().length < 2) e.nome = "Escreva seu nome.";
  if (![10, 11].includes(digitos(d.telefone).length)) e.telefone = "Coloque o telefone com DDD.";
  if (d.modo === "entrega") {
    if (d.rua.trim().length < 3) e.rua = "Escreva a rua.";
    if (!d.numero.trim()) e.numero = "Falta o número. Sem número, escreva S/N.";
    if (d.bairro.trim().length < 2) e.bairro = "Escreva o bairro.";
  }
  if (d.pagamento === "dinheiro" && d.troco.trim()) {
    const t = centavosDe(d.troco);
    if (!Number.isFinite(t) || t < valor) e.troco = `O valor precisa ser pelo menos ${reais(valor)}.`;
  }
  return e;
}

export function mensagem(ps: Pizza[], d: Dados): string {
  const pag = { cartao: "Cartão", pix: "Pix", dinheiro: "Dinheiro" }[d.pagamento];
  const troco = d.pagamento === "dinheiro" && d.troco.trim() ? `, troco para ${reais(centavosDe(d.troco))}` : "";
  const l = ["*Pedido pelo site*", ""];
  ps.forEach((p, i) => {
    const t = tamanhoDe(p.tamanho!);
    l.push(`*Pizza ${i + 1}: ${t.nome} (${t.cm} cm)*, ${reais(precoPizza(p))}`, ...descricao(p), "");
  });
  l.push(`*Total: ${reais(total(ps))}*${d.modo === "entrega" ? " (mais a taxa de entrega)" : ""}`, "");
  l.push(`Nome: ${d.nome.trim()}`, `Telefone: ${d.telefone.trim()}`);
  if (d.modo === "entrega") {
    l.push(`Entregar em: ${d.rua.trim()}, ${d.numero.trim()}, ${d.bairro.trim()}`);
    if (d.complemento.trim()) l.push(`Complemento: ${d.complemento.trim()}`);
    l.push(`Pagar na entrega: ${pag}${troco}`);
  } else l.push("Retirar na pizzaria", `Pagar no local: ${pag}${troco}`);
  if (d.obs.trim()) l.push(`Observação: ${d.obs.trim()}`);
  return l.join("\n");
}

export const linkWhatsApp = (numero: string, texto: string) =>
  `https://wa.me/${digitos(numero)}?text=${encodeURIComponent(texto)}`;

// O que veio guardado do navegador pode ser de outra versão do cardápio: só passa o que ainda existe.
export function lerPizzas(bruto: unknown): Pizza[] {
  if (!Array.isArray(bruto)) return [];
  const sabor = (s: unknown) => (typeof s === "string" && saborDe(s) && !saborDe(s).falta ? s : null);
  return bruto.flatMap((p) => (p && Number.isInteger(p.id) && Array.isArray(p.sabores)
    ? [{ id: p.id, tamanho: tamanhos.some((t) => t.id === p.tamanho) ? p.tamanho : null, meio: !!p.meio, sabores: [sabor(p.sabores[0]), p.meio ? sabor(p.sabores[1]) : null] as Pizza["sabores"] }]
    : []));
}
