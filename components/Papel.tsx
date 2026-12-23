"use client";
import { useEffect, useRef, useState } from "react";
import Busca, { useBusca } from "./Busca";
import { doces, PRECOS_DE_EXEMPLO, saborDe, tamanhos, type Sabor, type TamanhoId, type Tipo } from "@/lib/cardapio";
import { composicao, descricao, precoPizza, pronta, reais, tamanhoDe, total, type Lado, type Pizza } from "@/lib/pedido";

type Props = {
  pizzas: Pizza[]; atual: number; lado: Lado;
  onTamanho: (t: TamanhoId) => void; onDivisao: (meio: boolean) => void; onLado: (l: Lado) => void; onSabor: (id: string) => void;
  onSelecionar: (i: number) => void; onRepetir: (i: number) => void; onRemover: (i: number) => void; onOutra: () => void; onFechar: () => void; onDoces: () => void;
};
const tipoDe = (z: Pizza): Tipo => (doces.some((s) => s.id === z.sabores[0]) ? "doce" : "salgada");
const LADOS = ["Metade esquerda", "Metade direita"] as const;

// O papel que saiu da impressora: é nele que o cliente marca tamanho e sabores.
export default function Papel(p: Props) {
  const z = p.pizzas[p.atual], [trocando, setTrocando] = useState(false);
  const b = useBusca(tipoDe(z)), { tipo } = b;
  const corpo = useRef<HTMLDivElement>(null), titulo = useRef<HTMLHeadingElement>(null), escolha = useRef<HTMLHeadingElement>(null);
  const semTamanho = !z.tamanho || trocando, marcado = z.sabores[z.meio ? p.lado : 0];

  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, []);
  // outra pizza: volta ao começo do papel
  useEffect(() => { setTrocando(false); b.recomecar(tipoDe(z)); corpo.current?.scrollTo({ top: 0 }); }, [z.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (tipo === "doce") p.onDoces(); }, [tipo]); // eslint-disable-line react-hooks/exhaustive-deps

  const falta = p.pizzas.findIndex((x) => !pronta(x)), alvo = p.pizzas[falta];
  const pendente = falta < 0 ? "" : falta !== p.atual ? `Complete a pizza ${falta + 1}` : !alvo.tamanho ? "Escolha o tamanho" : alvo.meio && (alvo.sabores[0] || alvo.sabores[1]) ? "Escolha a outra metade" : "Escolha o sabor";
  const fechar = () => {
    if (falta < 0) return p.onFechar();
    if (falta !== p.atual) return p.onSelecionar(falta);
    if (alvo.meio && alvo.tamanho) p.onLado(alvo.sabores[0] ? 1 : 0);
    const h = alvo.tamanho ? escolha.current : corpo.current?.querySelector<HTMLElement>(".tamanhos button");
    h?.scrollIntoView({ block: "start", behavior: "smooth" }); h?.focus({ preventScroll: true });
  };
  const tamanho = (t: TamanhoId) => { p.onTamanho(t); setTrocando(false); requestAnimationFrame(() => { escolha.current?.focus({ preventScroll: true }); if (innerWidth < innerHeight || innerHeight < 520) escolha.current?.parentElement?.scrollIntoView({ block: "start" }); }); };

  const linha = (s: Sabor) => {
    const aqui = marcado === s.id, outra = z.meio && z.sabores[p.lado ? 0 : 1] === s.id;
    return (
      <li key={s.id}>
        <button type="button" className="sabor" aria-pressed={aqui} disabled={s.falta || outra} onClick={() => p.onSabor(s.id)}>
          <span className="marca" aria-hidden="true">{aqui && <svg viewBox="0 0 20 20" width="20" height="20"><path d="M3.5 10.5 8 15l8.5-10" fill="none" stroke="currentColor" strokeWidth="3" /></svg>}</span>
          <span><b>{s.nome}</b><span className="comp">{composicao(s)}</span></span>
          <span className="num">{s.falta ? "Hoje não tem" : outra ? "Na outra metade" : s.extra ? `mais ${reais(s.extra)}` : ""}</span>
        </button>
        {aqui && s.descricao && <p className="descricao">{s.descricao}</p>}
      </li>
    );
  };

  return (
    <section className="ticket" aria-label="Seu pedido">
      <div className="ticket-corpo" ref={corpo} data-lenis-prevent>
        <h1 ref={titulo} tabIndex={-1}>Pedido</h1>
        {p.pizzas.length > 1 && (
          <ol className="pizzas">
            {p.pizzas.map((x, i) => (
              <li key={x.id} aria-current={i === p.atual || undefined}>
                <button type="button" className="pizza" onClick={() => p.onSelecionar(i)}>
                  <span><b>Pizza {i + 1}{x.tamanho && `, ${tamanhoDe(x.tamanho).nome}`}</b>{descricao(x).map((l, j) => <span key={j}>{l}</span>)}{!pronta(x) && i !== p.atual && <span className="erro">Falta escolher</span>}</span>
                  <span className="num">{x.tamanho ? reais(precoPizza(x)) : ""}</span>
                </button>
                {i === p.atual && <span className="mini">
                  {pronta(x) && <button type="button" className="texto" onClick={() => p.onRepetir(i)}>Repetir esta</button>}
                  <button type="button" className="texto" onClick={() => p.onRemover(i)}>Tirar</button>
                </span>}
              </li>
            ))}
          </ol>
        )}

        {semTamanho ? (
          <div className="bloco">
            <h2>De que tamanho?</h2>
            <div className="tamanhos" role="group" aria-label="Tamanho da pizza">
              {tamanhos.map((t) => (
                <button key={t.id} type="button" aria-pressed={z.tamanho === t.id} onClick={() => tamanho(t.id)}>
                  <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><circle cx="24" cy="24" r={t.cm / 2} fill="none" stroke="currentColor" strokeWidth="2.5" /></svg>
                  <b>{t.nome}</b><span>{t.cm} cm</span><span className="num">{reais(t.preco)}</span>
                </button>
              ))}
            </div>
            {PRECOS_DE_EXEMPLO && <p className="exemplo">Preços de exemplo, ainda não são os da PizzAry.</p>}
          </div>
        ) : (
          <p className="feito"><span>Tamanho</span><b>{tamanhoDe(z.tamanho!).nome}, {tamanhoDe(z.tamanho!).cm} cm</b><button type="button" className="texto" onClick={() => setTrocando(true)}>Trocar<span className="oculto"> o tamanho</span></button></p>
        )}

        {z.tamanho && !trocando && (
          <div className="bloco">
            <h2 ref={escolha} tabIndex={-1}>{z.meio ? "Quais sabores?" : "Qual sabor?"}</h2>
            <div className="divisao" role="group" aria-label="Divisão da pizza">
              <button type="button" aria-pressed={!z.meio} onClick={() => p.onDivisao(false)}><Disco />Inteira</button>
              <button type="button" aria-pressed={z.meio} onClick={() => p.onDivisao(true)}><Disco lado={2} />Meio a meio</button>
            </div>
            {z.meio && (
              <div className="metades" role="group" aria-label="Metade que você está escolhendo">
                {([0, 1] as const).map((l) => (
                  <button key={l} type="button" aria-pressed={p.lado === l} onClick={() => p.onLado(l)}>
                    <Disco lado={l} /><span><span>{LADOS[l]}</span><b>{z.sabores[l] ? saborDe(z.sabores[l]!).nome : "Escolher"}</b></span>
                  </button>
                ))}
              </div>
            )}
            <Busca b={b}>{(achados) => <ul className="sabores">{achados.map(linha)}</ul>}</Busca>
          </div>
        )}
      </div>
      <div className="ticket-pe">
        <p className="conta"><span>{z.tamanho ? `${tamanhoDe(z.tamanho).nome}${descricao(z).length ? `, ${descricao(z).join(" e ").replace(/ e Metade/, " e metade").replace(/^M/, "m")}` : ""}` : p.pizzas.length > 1 ? `Pizza ${p.atual + 1}` : "Total"}</span><strong className="num">{reais(total(p.pizzas))}</strong></p>
        <div className="pe-botoes">
          {falta < 0 && <button type="button" className="botao claro" onClick={p.onOutra}><span className="longo">Adicionar outra pizza</span><span className="curto">Mais uma pizza</span></button>}
          <button type="button" className={`botao ${falta < 0 ? "" : "claro"}`} onClick={fechar}>{pendente || "Fechar pedido"}</button>
        </div>
      </div>
    </section>
  );
}

// 0 e 1 pintam uma metade; 2 mostra a divisão; sem lado, a pizza inteira
const Disco = ({ lado }: { lado?: 0 | 1 | 2 }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10" fill={lado === undefined ? "currentColor" : "none"} />
    {lado !== undefined && <path d="M12 2v20" />}
    {lado === 0 && <path d="M12 2a10 10 0 0 0 0 20z" fill="currentColor" />}{lado === 1 && <path d="M12 2a10 10 0 0 1 0 20z" fill="currentColor" />}
  </svg>
);
