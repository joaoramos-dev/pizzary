"use client";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { HORARIO } from "@/lib/cardapio";
import { agora, useAgora } from "@/lib/relogio";
import { abreEm, descricao, precoPizza, reais, tamanhoDe, total, validar, type Dados, type Erros, type Pizza } from "@/lib/pedido";

type Props = {
  pizzas: Pizza[]; dados: Dados; enviado: boolean; link: string; texto: string;
  onDados: (d: Dados) => void;
  onEditar: (i: number) => void; onOutra: () => void;
  onEnviar: () => void; onCorrigir: () => void; onNovo: () => void;
};

// Formulário preso na porta do forno e aviso final.
export default function Dados(p: Props) {
  const form = useRef<HTMLFormElement>(null), titulo = useRef<HTMLHeadingElement>(null);
  const [erros, setErros] = useState<Erros>({});
  const valor = total(p.pizzas);
  const d = p.dados, abre = abreEm(HORARIO, useAgora());
  const [copiado, setCopiado] = useState("");
  const copiar = () => navigator.clipboard.writeText(p.texto).then(() => setCopiado("Pedido copiado."), () => setCopiado("Não deu para copiar. Use o botão do WhatsApp."));

  useEffect(() => { titulo.current?.focus({ preventScroll: true }); }, [p.enviado]);

  const muda = (k: keyof Dados, v: string) => {
    p.onDados({ ...d, [k]: v });
    if (erros[k]) setErros({ ...erros, [k]: undefined });
  };
  const enviar = (ev: FormEvent) => {
    ev.preventDefault();
    const e = validar(d, valor);
    setErros(e);
    const primeiro = Object.keys(e)[0];
    if (primeiro) (form.current?.elements.namedItem(primeiro) as HTMLElement | null)?.focus();
    else if (!abreEm(HORARIO, agora())) p.onEnviar();
  };
  const campo = (k: "nome" | "telefone" | "rua" | "numero" | "bairro" | "complemento" | "troco" | "obs", rotulo: string,
    extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={`campo campo-${k}`}>
      <label htmlFor={k}>{rotulo}</label>
      <input id={k} name={k} value={d[k]} onChange={(e) => muda(k, e.target.value)}
        aria-invalid={!!erros[k]} aria-describedby={erros[k] ? `${k}-erro` : undefined} {...extra} />
      {erros[k] && <p className="erro" id={`${k}-erro`}>{erros[k]}</p>}
    </div>
  );
  const opcao = (grupo: "modo" | "pagamento", v: string, rotulo: ReactNode) => (
    <label className="opcao">
      <input type="radio" name={grupo} value={v} checked={d[grupo] === v} onChange={() => muda(grupo, v)} />
      <span>{rotulo}</span>
    </label>
  );

  return (
    <section className={`papel ${p.enviado ? "papel-enviado" : ""}`}>
          {p.enviado ? (
            <div className="enviado">
              <h1 ref={titulo} tabIndex={-1}>Falta só apertar enviar no WhatsApp</h1>
              <p>O pedido está escrito na conversa. A pizzaria começa a preparar depois que você enviar a mensagem e ela confirmar.</p>
              <div className="acoes">
                <a className="botao" href={p.link} target="_blank" rel="noopener noreferrer">Abrir de novo</a>
                <button type="button" className="botao claro" onClick={copiar}>Copiar pedido</button>
                <button type="button" className="texto" onClick={p.onCorrigir}>Corrigir pedido</button>
                <button type="button" className="texto" onClick={p.onNovo}>Fazer outro pedido</button>
              </div>
              <p role="status">{copiado}</p>
            </div>
          ) : (
            <form ref={form} onSubmit={enviar} noValidate>
              <h1 ref={titulo} tabIndex={-1}>Para onde vai a pizza?</h1>
              <fieldset className="opcoes duas">
                <legend className="oculto">Como você quer receber</legend>
                {opcao("modo", "entrega", <><b>Receber em casa</b> Paga na entrega</>)}
                {opcao("modo", "retirada", <><b>Buscar na pizzaria</b> Paga no local</>)}
              </fieldset>
              <div className="campos">
                {campo("nome", "Nome", { autoComplete: "name" })}
                {campo("telefone", "Telefone com DDD", { type: "tel", autoComplete: "tel-national", inputMode: "tel" })}
                {d.modo === "entrega" && <>
                  {campo("rua", "Rua", { autoComplete: "address-line1" })}
                  {campo("numero", "Número")}
                  {campo("bairro", "Bairro", { autoComplete: "address-level3" })}
                  {campo("complemento", "Complemento ou referência (opcional)")}
                </>}
              </div>
              <fieldset className="opcoes tres">
                <legend>{d.modo === "entrega" ? "Como vai pagar na entrega" : "Como vai pagar no local"}</legend>
                {opcao("pagamento", "cartao", <b>Cartão</b>)}
                {opcao("pagamento", "pix", <b>Pix</b>)}
                {opcao("pagamento", "dinheiro", <b>Dinheiro</b>)}
              </fieldset>
              <div className="campos">
                {d.pagamento === "dinheiro" && campo("troco", "Troco para quanto? (opcional)", { inputMode: "decimal", placeholder: "R$ 100,00" })}
                {campo("obs", "Observação (opcional)")}
              </div>

              <h2>Seu pedido</h2>
              <ul className="resumo">
                {p.pizzas.map((x, i) => {
                  const t = tamanhoDe(x.tamanho!);
                  return (
                    <li key={x.id}>
                      <div><b>{t.nome}, {t.cm} cm</b>{descricao(x).map((l, j) => <span key={j}>{l}</span>)}
                        <button type="button" className="texto" onClick={() => p.onEditar(i)}>Mudar<span className="oculto"> a pizza {i + 1}</span></button>
                      </div>
                      <span className="num">{reais(precoPizza(x))}</span>
                    </li>
                  );
                })}
              </ul>
              <button type="button" className="botao claro largo" onClick={p.onOutra}>Adicionar outra pizza</button>
              <p className="total"><span>Total</span><strong className="num">{reais(valor)}</strong></p>
              {d.modo === "entrega" && <p className="nota">Taxa de entrega a combinar na conversa.</p>}
              {abre && <p className="erro" role="status">A pizzaria está fechada. Abre {abre}.</p>}
              <button className="botao largo grande" disabled={!!abre}>Enviar pedido no WhatsApp</button>
            </form>
          )}
    </section>
  );
}
