"use client";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { doces, salgadas, type Sabor, type Tipo } from "@/lib/cardapio";
import { buscar } from "@/lib/pedido";

export const GRUPOS = { salgada: ["Da casa", "Calabresa", "Frango", "Porco", "Leves", "Queijos", "Peixes"], doce: ["Banana", "Chocolate", "Morango", "Doce de leite e goiabada"] };

// Busca, abas e grupos, no papel do pedido e no cardápio da loja fechada.
export function useBusca(inicial: Tipo) {
  const [tipo, setTipo] = useState<Tipo>(inicial), [grupo, setGrupo] = useState(""), [texto, setTexto] = useState("");
  const buscando = !!texto.trim(), lista = tipo === "salgada" ? salgadas : doces;
  // a busca olha as duas abas; os grupos valem só sem busca
  const achados = useMemo(() => (buscando ? buscar([...lista, ...(tipo === "salgada" ? doces : salgadas)], texto) : grupo ? lista.filter((s) => s.grupo === grupo) : lista), [buscando, texto, lista, tipo, grupo]);
  const recomecar = useCallback((t: Tipo) => { setTexto(""); setGrupo(""); setTipo(t); }, []);
  return { tipo, setTipo, grupo, setGrupo, texto, setTexto, buscando, achados, recomecar };
}

export default function Busca({ b, children }: { b: ReturnType<typeof useBusca>; children: (achados: Sabor[]) => ReactNode }) {
  const campo = useRef<HTMLInputElement>(null);
  return (
    <>
      <div className="achar">
        <label className="oculto" htmlFor="busca">Buscar por sabor ou ingrediente</label>
        <input id="busca" ref={campo} type="search" placeholder="Buscar sabor ou ingrediente" autoComplete="off" enterKeyHint="search" value={b.texto} onChange={(e) => b.setTexto(e.target.value)} />
        {!b.buscando && <>
          <div className="abas" role="group" aria-label="Tipo de pizza">
            <button type="button" aria-pressed={b.tipo === "salgada"} onClick={() => { b.setTipo("salgada"); b.setGrupo(""); }}>Salgadas <span className="num">{salgadas.length}</span></button>
            <button type="button" aria-pressed={b.tipo === "doce"} onClick={() => { b.setTipo("doce"); b.setGrupo(""); }}>Doces <span className="num">{doces.length}</span></button>
          </div>
          <div className="grupos" role="group" aria-label="Grupo de sabores">
            {["", ...GRUPOS[b.tipo]].map((g) => <button key={g} type="button" aria-pressed={b.grupo === g} onClick={() => b.setGrupo(g)}>{g || "Todos"}</button>)}
          </div>
        </>}
      </div>
      <p className="oculto" aria-live="polite">{b.buscando ? `${b.achados.length} sabores encontrados` : ""}</p>
      {b.achados.length ? children(b.achados) : (
        <div className="vazio"><p>Nenhum sabor com esse nome.</p><button type="button" className="botao claro" onClick={() => { b.setTexto(""); campo.current?.focus(); }}>Ver todos</button></div>
      )}
    </>
  );
}
