import test from "node:test";
import assert from "node:assert/strict";
import { abreEm, desvioDe, modoDe, noRio, buscar, centavosDe, composicao, dadosVazios, descricao, lerPizzas, linkWhatsApp, mensagem, mudarDivisao, nova, porSabor, precoPizza, pronta, reais, total, validar, type Pizza } from "./pedido.ts";
import { doces, HORARIO, saborDe, sabores, salgadas, tamanhos, type Horario } from "./cardapio.ts";
import { celulaDe, pecaDe, pecasDoces, pecasSalgadas, receita, type PecaId } from "./camadas.ts";

const F = tamanhos[0].preco;
const p: Pizza = { ...nova(1), tamanho: "familia", sabores: ["portuguesa", null] };
const ok = { ...dadosVazios, nome: "Ana", telefone: "(11) 91234-5678", rua: "Rua A", numero: "10", bairro: "Centro" };

test("77 sabores, sem repetir, todos com camadas que existem no atlas certo", () => {
  assert.equal(salgadas.length, 47); assert.equal(doces.length, 30);
  assert.equal(new Set(sabores.map((s) => s.id)).size, 77);
  const usadas = new Set(sabores.flatMap((s) => s.camadas));
  assert.equal(usadas.size, 47);
  assert.equal(pecasSalgadas.length + pecasDoces.length, 45);
  for (const s of sabores) for (const id of receita(s.camadas).pecas) assert.ok(pecaDe(id), `${s.nome}: ${id}`);
  for (const s of sabores) for (const d of s.depois ?? []) assert.ok(s.camadas.includes(d));
  assert.deepEqual(sabores.filter((s) => /^(super|família)\b/i.test(s.nome)), []);
});
test("creme cobre a massa só quando é a primeira camada", () => {
  assert.ok(receita(saborDe("choconinho").camadas).creme);
  const b = receita(saborDe("banana-com-chocolate").camadas);
  assert.equal(b.creme, undefined); assert.ok(b.queijo); assert.ok(b.pecas.includes("chocolate-ao-leite"));
  assert.equal(celulaDe("banana" as PecaId).atlas, 1);
});
test("pizza só fica pronta com tamanho e todos os sabores", () => {
  assert.ok(!pronta(nova(1))); assert.ok(!pronta({ ...p, tamanho: null })); assert.ok(pronta(p));
  const m = mudarDivisao(p, true);
  assert.ok(!pronta(m)); assert.deepEqual(m.sabores, ["portuguesa", null]);
  const c = porSabor(m, 1, "carioca");
  assert.ok(pronta(c)); assert.deepEqual(descricao(c), ["Metade Portuguesa", "Metade Carioca"]);
  assert.deepEqual(mudarDivisao(c, false).sabores, ["portuguesa", null]);
  assert.deepEqual(porSabor(p, 1, "carioca").sabores, ["carioca", null]);
});
test("preço: tamanho, acréscimo do atum e regra do meio a meio", () => {
  assert.equal(precoPizza(nova(1)), 0); assert.equal(precoPizza(p), F);
  const atum = "atum-acebolado-com-oregano", m = porSabor(porSabor(mudarDivisao(p, true), 0, atum), 1, "carioca");
  assert.equal(precoPizza({ ...p, sabores: [atum, null] }), F + 299);
  assert.equal(precoPizza(m, "maior"), F + 299); assert.equal(precoPizza(m, "media"), F + 150);
  assert.equal(total([p, { ...p, tamanho: "gigante" }]), F + tamanhos[2].preco);
});
test("busca por nome ou ingrediente, sem ligar para acento", () => {
  const n = (t: string) => buscar(sabores, t).map((s) => s.nome);
  assert.ok(n("bacon").includes("Carioca") && n("bacon").includes("Frango caipira"));
  assert.equal(n("bacon")[0], "Bacon com ovos");
  assert.ok(n("mussarela").length > 40); assert.ok(n("pacoca").includes("Banoffe"));
  assert.deepEqual(n("frango cheddar"), ["Frango aos 5 queijos"]);
  assert.deepEqual(n("abacaxi"), []); assert.equal(n("  ").length, 77);
  assert.equal(composicao(saborDe("mucarela")), "Molho e muçarela");
});
test("horário, inclusive depois da meia-noite", () => {
  const h: Horario = [[18, 25], null, [18, 23], [18, 23], [18, 23], [18, 25], [18.5, 25]];
  assert.equal(abreEm(null, new Date()), null);
  assert.equal(abreEm(h, new Date("2026-12-20T19:00-03:00")), null); // domingo
  assert.equal(abreEm(h, new Date("2026-12-21T00:30-03:00")), null); // segunda, ainda do domingo
  assert.equal(abreEm(h, new Date("2026-12-21T12:00-03:00")), "amanhã às 18h");
  assert.equal(abreEm(h, new Date("2026-12-26T12:00-03:00")), "hoje às 18h30");
});
test("valores digitados viram centavos", () => {
  for (const [s, v] of [["100", 10000], ["R$ 100,50", 10050], ["1.000", 100000], ["1.234,50", 123450], ["99.90", 9990], ["", 0]] as const)
    assert.equal(centavosDe(s), v, s);
});
test("endereço só é exigido na entrega", () => {
  assert.deepEqual(validar(ok, 5000), {});
  assert.deepEqual(Object.keys(validar({ ...ok, rua: "", numero: "", bairro: "" }, 1)), ["rua", "numero", "bairro"]);
  assert.deepEqual(validar({ ...ok, modo: "retirada", rua: "", numero: "", bairro: "" }, 1), {});
  assert.ok(validar({ ...ok, telefone: "123" }, 1).telefone);
  assert.ok(validar({ ...ok, pagamento: "dinheiro", troco: "20" }, 5000).troco);
  assert.equal(validar({ ...ok, pagamento: "dinheiro", troco: "" }, 5000).troco, undefined);
});
test("mensagem com três pizzas, uma meio a meio", () => {
  const meia = porSabor(porSabor(mudarDivisao({ ...p, tamanho: "gigante" }, true), 0, "frango-com-catupiry"), 1, "calabresa-acebolada-com-oregano");
  const ps = [p, meia, { ...p, tamanho: "super" as const, sabores: ["romeu-e-julieta", null] as Pizza["sabores"] }];
  const m = mensagem(ps, { ...ok, obs: "sem orégano & bem assada" });
  assert.match(m, /Pizza 2: Gigante \(45 cm\)/); assert.match(m, /Metade Frango com Catupiry\nMetade Calabresa acebolada com orégano/);
  assert.match(m, /Romeu e Julieta/); assert.ok(m.includes(`*Total: ${reais(total(ps))}* (mais a taxa de entrega)`));
  assert.equal(new URL(linkWhatsApp("+55 (11) 9", m)).searchParams.get("text"), m);
  const r = mensagem([p], { ...ok, modo: "retirada" });
  assert.match(r, /Pagar no local/); assert.doesNotMatch(r, /Entregar em|taxa/);
  assert.equal(reais(5200), "R$ 52,00");
});
test("pedido guardado de versão antiga não quebra", () => {
  assert.deepEqual(lerPizzas([p]), [p]);
  assert.deepEqual(lerPizzas([{ id: 1, tamanho: "G", itens: {} }, null, 3]), []);
  assert.deepEqual(lerPizzas([{ ...p, tamanho: "G", sabores: ["nada", "x"] }]), [nova(1)]);
  assert.deepEqual(lerPizzas("x"), []);
});
test("a hora que vale é a do Rio, e ela decide como a loja aparece", () => {
  assert.deepEqual(noRio(new Date("2026-12-24T02:30:00Z")), { dia: 3, hora: 23.5 }); // quinta em Londres, ainda quarta no Rio
  const as = (h: string) => new Date(`2026-12-23T${h}-03:00`), h: Horario = Array(7).fill([17.5, 23.5]);
  for (const [hora, modo] of [["00:00:00", "madrugada"], ["05:59:59", "madrugada"], ["06:00:00", "dia"], ["17:29:59", "dia"], ["17:30:00", "aberta"], ["23:29:59", "aberta"], ["23:30:00", "madrugada"]]) assert.equal(modoDe(h, as(hora)), modo, hora);
  assert.equal(abreEm(h, as("17:29:59")), "hoje às 17h30"); assert.equal(abreEm(h, as("23:30:00")), "amanhã às 17h30");
  assert.equal(modoDe(null, as("03:00:00")), "aberta");
  assert.equal(HORARIO?.length, 7);
  assert.equal(desvioDe(undefined), 0); assert.equal(desvioDe("banana"), 0);
  assert.ok(Math.abs(noRio(new Date(Date.now() + desvioDe("14:00"))).hora - 14) < 0.01);
});
