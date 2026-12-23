"use client";
import { useEffect, useRef } from "react";
import Busca, { GRUPOS, useBusca } from "./Busca";
import { PRECOS_DE_EXEMPLO, tamanhos, type Sabor } from "@/lib/cardapio";
import { composicao, reais } from "@/lib/pedido";

// O cardápio colado na porta da loja fechada: só para ler. abre: quando a loja abre; null se ela abriu enquanto o cliente lia.
export default function Cardapio({ abre, onVoltar, onPedir }: { abre: string | null; onVoltar: () => void; onPedir: () => void }) {
  const b = useBusca("salgada"), titulo = useRef<HTMLHeadingElement>(null), corpo = useRef<HTMLDivElement>(null);
  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, []);

  const lista = (ss: Sabor[]) => (
    <ul className="sabores">
      {ss.map((s) => (
        <li key={s.id} className="prato">
          <span><b>{s.nome}</b><span className="comp">{composicao(s)}</span></span>
          <span className="num">{s.falta ? "Hoje não tem" : s.extra ? `mais ${reais(s.extra)}` : ""}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="ticket cardapio" role="dialog" aria-modal="true" aria-label="Cardápio">
      <div className="ticket-corpo" ref={corpo} data-lenis-prevent>
        <h1 ref={titulo} tabIndex={-1}>Cardápio</h1>
        <div className="bloco">
          <ul className="precos" aria-label="Preço por tamanho">
            {tamanhos.map((t) => <li key={t.id}><b>{t.nome}</b><span>{t.cm} cm</span><span className="num">{reais(t.preco)}</span></li>)}
          </ul>
          <p className="nota">Qualquer sabor, inteira ou meio a meio.</p>
          {PRECOS_DE_EXEMPLO && <p className="exemplo">Preços de exemplo, ainda não são os da PizzAry.</p>}
        </div>
        <div className="bloco">
          <Busca b={b}>
            {(achados) => (b.buscando || b.grupo ? lista(achados) : GRUPOS[b.tipo].map((g) => <div key={g} className="grupo"><h2>{g}</h2>{lista(achados.filter((s) => s.grupo === g))}</div>))}
          </Busca>
        </div>
      </div>
      <div className="ticket-pe">
        <p className="conta" role="status"><span>{abre ? "Fechado agora" : "A loja abriu"}</span><strong>{abre ? `Abre ${abre}` : "Aberto"}</strong></p>
        <div className="pe-botoes">
          <button type="button" className="botao claro" onClick={onVoltar}>Voltar para a rua</button>
          {!abre && <button type="button" className="botao" onClick={onPedir}>Fazer pedido</button>}
        </div>
      </div>
    </section>
  );
}
