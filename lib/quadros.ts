import type { Modo } from "./pedido.ts";
import { Motor } from "./filme-motor.ts";
// Lado da página do filme da rolagem. O trabalho pesado fica em filme-motor.ts, que roda num worker quando o navegador permite.

/** pasta das fotos, mapa de movimento e quantidade de quadros. Aberta: da calçada à impressora. Fechada: da calçada ao cardápio na porta; de dia e de madrugada a câmera é a mesma, e o mapa também */
export type Filme = { pasta: string; fluxo: string; total: number };
export type Formato = "retrato" | "paisagem";
export const filmeDe = (modo: Modo, formato: Formato): Filme => (modo === "aberta" ? { pasta: formato, fluxo: `${formato}/fluxo`, total: 150 } : { pasta: `${modo}/${formato}`, fluxo: `fechada-${formato}`, total: 60 });
/** só cinco fotos paradas: economia de dados ligada ou rede muito lenta. "3g" não conta: o navegador chama assim qualquer rede com resposta acima de uns 270 ms, comum no 4G */
export const economizar = () => {
  const rede = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!rede?.saveData || /2g/.test(rede?.effectiveType ?? "");
};

export type Pedido = { que: "filme"; tela?: OffscreenCanvas; filme: Filme; poupar: boolean; peso: number; raiz: string } | { que: "ir"; progresso: number } | { que: "parar" | "seguir" };
export type Recado = { quadro?: number; chegou?: boolean; completo?: boolean };

// uma tela só pode ser entregue a um worker uma vez; se a página for montada de novo sobre a mesma tela, o worker continua
const donos = new WeakMap<HTMLCanvasElement, { w: Worker; fim?: ReturnType<typeof setTimeout> }>();

export class Quadros {
  private w: Worker | null = null;
  private motor: Motor | null = null;
  private estado = { chegou: false, completo: false };
  private progresso = 0;
  private caiu = false;

  constructor(private tela: HTMLCanvasElement, filme: Filme, poupar: boolean) {
    // a roda do mouse já chega suavizada pelo Lenis; o dedo rola aos saltos e pede mais peso
    const peso = matchMedia("(pointer: fine)").matches ? 30 : 11, raiz = location.origin;
    let dono = donos.get(tela), entrega: OffscreenCanvas | undefined;
    if (!dono && typeof Worker !== "undefined" && "transferControlToOffscreen" in tela) {
      try {
        const w = new Worker(new URL("./filme-worker.ts", import.meta.url), { type: "module" });
        entrega = tela.transferControlToOffscreen(); dono = { w }; donos.set(tela, dono);
      } catch (e) { console.warn("O filme roda na própria página", e); }
    }
    if (dono) {
      clearTimeout(dono.fim); this.w = dono.w;
      this.w.onmessage = ({ data }: MessageEvent<Recado>) => { if (data.quadro !== undefined) tela.dataset.quadro = String(data.quadro); else Object.assign(this.estado, data); };
      this.w.onerror = () => { this.caiu = true; }; // fica a foto parada, e a rolagem ainda leva ao pedido
      this.pedir({ que: "filme", tela: entrega, filme, poupar, peso, raiz }, entrega ? [entrega] : []);
    } else this.motor = new Motor(tela, filme, poupar, peso, raiz, (quadro) => { tela.dataset.quadro = String(quadro); });
  }
  private pedir(p: Pedido, junto: Transferable[] = []) { this.w?.postMessage(p, junto); }
  ir(progresso: number) { this.progresso = progresso; if (this.motor) this.motor.ir(progresso); else this.pedir({ que: "ir", progresso }); }
  /** só na própria página; o worker tem o seu relógio */
  andar(dt: number) { this.motor?.andar(dt); }
  get chegou() { return this.motor?.chegou ?? (this.caiu ? this.progresso > 0.99 : this.estado.chegou); }
  /** o filme inteiro já baixou, então a rede e o processador estão livres */
  get completo() { return this.motor?.completo ?? (this.caiu || this.estado.completo); }
  /** começa a baixar, ou retoma o que faltou depois de parar() */
  seguir() { if (this.motor) this.motor.seguir(); else this.pedir({ que: "seguir" }); }
  /** quem pula para o pedido não baixa o resto */
  parar() { if (this.motor) this.motor.parar(); else this.pedir({ que: "parar" }); }
  /** a cena saiu da página */
  largar() {
    this.parar(); const dono = donos.get(this.tela); if (!dono) return;
    dono.fim = setTimeout(() => { dono.w.terminate(); donos.delete(this.tela); }, 1000);
  }
}
