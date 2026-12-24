// O filme da rolagem fora da página: decodificar e subir as fotos não atrasa a rolagem nem os botões.
import { Motor } from "./filme-motor.ts";
import type { Pedido, Recado } from "./quadros.ts";

const eu = self as unknown as { onmessage: (e: MessageEvent<Pedido>) => void; postMessage: (r: Recado) => void };
let tela: OffscreenCanvas | null = null, motor: Motor | null = null, antes = 0, rodando = false, dito = "";

const laco = (t: number) => {
  if (!rodando || !motor) { rodando = false; return; }
  requestAnimationFrame(laco);
  motor.andar((t - antes) / 1000); antes = t;
  const { chegou, completo } = motor, r = `${chegou} ${completo}`;
  if (r !== dito) { dito = r; eu.postMessage({ chegou, completo }); }
};
const rodar = () => { if (rodando) return; rodando = true; requestAnimationFrame((t) => { antes = t; laco(t); }); };

eu.onmessage = ({ data: d }) => {
  if (d.que === "filme") {
    tela = d.tela ?? tela; motor?.parar(); dito = "";
    motor = new Motor(tela!, d.filme, d.poupar, d.peso, d.raiz, (quadro) => eu.postMessage({ quadro })); rodar();
  } else if (d.que === "ir") motor?.ir(d.progresso);
  else if (d.que === "parar") { motor?.parar(); rodando = false; }
  else { motor?.seguir(); rodar(); }
};
