# PizzAry

O site começa na calçada da pizzaria. A rolagem leva a câmera até o balcão, a impressora solta o papel do pedido, o atendente o entrega ao pizzaiolo e nele o cliente escolhe tamanho e sabores, com a pizza se montando na bancada. Ao fechar, as pizzas entram no forno, a porta fecha e o cliente informa endereço e pagamento. O pedido segue pelo WhatsApp e, no site, o atendente fecha a caixa e a entrega no balcão. O roteiro completo está em `ROTEIRO.md`.

- `components/Porta.tsx`: decide, pela hora do Rio, entre a loja aberta e a fechada, e troca uma pela outra na hora certa.
- `components/Fechada.tsx` e `components/Cardapio.tsx`: a porta de aço e o cardápio só para ler, fora do horário.
- `components/Loja.tsx`: etapas, câmera, forno e botão voltar.
- `components/Papel.tsx`: o papel do pedido. `components/Dados.tsx`: endereço, pagamento e envio.
- `components/Clipe.tsx`: as cenas em tempo real, as mãos com o papel e a caixa no balcão.
- `lib/quadros.ts`: lado da página do filme da rolagem. O trabalho fica em `lib/filme-motor.ts`, que roda em `lib/filme-worker.ts`, fora da página: baixa e decodifica os quadros, mistura os vizinhos e só deixa a câmera andar por onde eles já chegaram.
- `lib/cena.ts`: bancada, pizzas e forno em WebGL. Só é baixada perto do fim do filme.
- `lib/cardapio.ts`, `lib/camadas.ts` e `lib/pedido.ts`: sabores, desenho de cada ingrediente, preços e texto do pedido.
- `cena-loja/`: cena da loja no Blender. `mao.py` calcula as mãos com luva, as mangas e as poses.

```
npm install
npm run dev
npm test
```

Para ver a loja em outra hora, sem mexer no relógio do computador, use `http://localhost:3000/?hora=14:00` (fechada, de dia), `?hora=02:00` (fechada, de madrugada) ou `?hora=20:00` (aberta). Só funciona com `npm run dev`.

A página é montada a cada visita, porque depende da hora: a hospedagem precisa rodar o Next.js, não só servir arquivos.

## Antes de publicar

1. Copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_WHATSAPP` (só dígitos, com 55 e DDD). Sem ele, o WhatsApp pede para o cliente escolher o contato.
2. Em `lib/cardapio.ts`, troque os preços e mude `PRECOS_DE_EXEMPLO` para `false`. Confira `REGRA_DO_MEIO` (hoje cobra a metade mais cara) e `HORARIO`.
3. Para tirar um sabor do dia, ponha `falta: true` nele.

## Filme e entrega

A rolagem leva da calçada à impressora em 150 quadros, em `public/filme/retrato` (celular) e `public/filme/paisagem`. Dali, dois vídeos de 30 quadros por segundo tocam sozinhos: `maos-*.mp4` (5,5 s, a mão leva o papel até a bancada) e, depois do envio, `entrega-*.mp4` (4,4 s, com o último quadro em `entrega-*.webp`). Para refazer, com o Blender 5.2 e o ffmpeg:

```
node cena-loja/texturas.mjs
blender -b --factory-startup -P cena-loja/loja.py -- retrato <pasta> 0-149 540 64
blender -b --factory-startup -P cena-loja/loja.py -- paisagem <pasta> 0-149 1440 64
node cena-loja/quadros.mjs <pasta> <retrato|paisagem> <61 no celular, 74 no computador>
blender -b --factory-startup -P cena-loja/loja.py -- retrato <pasta> 0-149 120 1 fluxo
blender -b --factory-startup -P cena-loja/loja.py -- paisagem <pasta> 0-149 240 1 fluxo
node cena-loja/fluxo.mjs <pasta> <retrato|paisagem>
blender -b --factory-startup -P cena-loja/loja.py -- retrato <pasta> 0-164 540 48 maos
blender -b --factory-startup -P cena-loja/loja.py -- paisagem <pasta> 0-164 1440 48 maos
node cena-loja/clipe.mjs <pasta> <retrato|paisagem> maos <28 no celular, 24 no computador>
blender -b --factory-startup -P cena-loja/loja.py -- retrato <pasta> 0-131 540 48 entrega
blender -b --factory-startup -P cena-loja/loja.py -- paisagem <pasta> 0-131 1280 48 entrega
node cena-loja/clipe.mjs <pasta> <retrato|paisagem> entrega
```

A loja fechada tem dois filmes de 60 quadros, `dia` e `madrugada`, que terminam no cardápio da porta. Para refazer (troque `dia` por `madrugada`; o fluxo é o mesmo para os dois):

```
blender -b --factory-startup -P cena-loja/loja.py -- retrato <pasta> 0-59 540 48 dia
blender -b --factory-startup -P cena-loja/loja.py -- paisagem <pasta> 0-59 1440 48 dia
node cena-loja/quadros.mjs <pasta> <dia/retrato|dia/paisagem> <61 no celular, 74 no computador>
blender -b --factory-startup -P cena-loja/loja.py -- retrato <pasta> 0-59 120 1 fluxo dia
blender -b --factory-startup -P cena-loja/loja.py -- paisagem <pasta> 0-59 240 1 fluxo dia
node cena-loja/fluxo.mjs <pasta> <retrato|paisagem> fechada
```

Os nomes no cartaz vêm de `lib/cardapio.ts`, por `texturas.mjs`. Se um sabor entrar ou sair, o cardápio da tela muda na hora; o cartaz da foto só muda refazendo os filmes.

O último quadro do filme é igual ao primeiro das mãos, e o último das mãos usa a câmera, o granito e a farinha de `lib/cena.ts`. Se mudar a bancada ali, rode `texturas.mjs` e refaça os quadros 69 a 164 das mãos. `cena-loja/cor.mjs` acerta a cor entre o Blender e a bancada ao vivo.

`fluxo.webp` guarda para onde cada ponto da imagem anda de um quadro ao outro. Com ele, `lib/filme-motor.ts` desloca a foto em vez de misturar duas, e a rolagem corre sem imagem dupla. Refaça o fluxo sempre que mudar a câmera ou os objetos do filme.

As mãos vêm de `cena-loja/mao.npz`, feito por `mao-base.py` a partir de "Hand - Realistic", de Dan Ulrich, no pacote [Human Base Meshes](https://download.blender.org/demo/asset-bundles/human-base-meshes/) do Blender Studio (licença CC0). As poses ficam em `POSES`, em `mao.py`: ângulos de cada junta, em graus.

A placa e a tampa da caixa são provisórias, desenhadas a partir da foto da fachada. Troque `cena-loja/tex/placa.png` e `cena-loja/tex/tampa.png` pela arte original e refaça as cenas.

## Imagens da comida

Todas vistas de cima, luz vindo do alto à esquerda, fundo transparente em WebP.

- Em `public/img`: `massa`, `molho`, `queijo` e `assada`, quadradas, mesma escala e centro.
- Em `fotos`: `ingrediente-0` a `ingrediente-3`, quatro pedaços diferentes. O lado em cm está em `lib/camadas.ts`. Depois de trocar, rode `npm run atlas`.

`npm run imagens` recria as provisórias e **sobrescreve** `public/img` e `fotos`, menos a logo.
