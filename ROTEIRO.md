# PizzAry: roteiro do site

O cliente chega na calçada da PizzAry à noite, vai até o balcão, faz o pedido e acompanha as pizzas até o forno fechar. Depois informa endereço e pagamento, e o pedido segue pelo WhatsApp.

Este documento define o que construir. Os pontos marcados com **[confirmar]** dependem da pizzaria e estão reunidos no fim.

## 1. Para quem e para quê

- **Quem chega:** morador da região, à noite, com fome, quase sempre no celular e vindo de um link do Instagram ou do WhatsApp.
- **O que precisa fazer:** montar uma ou mais pizzas e enviar o pedido.
- **Deu certo quando:** um cliente novo sente que entrou na loja, e um cliente antigo pede em menos de um minuto usando o atalho.
- **O que só a PizzAry tem:** a fachada com o varal de lâmpadas, o balcão de azulejo estampado, as pilhas de caixas e 77 sabores com a assinatura do chefe Ary.

## 2. Direção visual

**O lugar real é o design.** Nada de pizzaria italiana genérica, parede de tijolo de banco de imagem ou mesa rústica. Tudo sai da foto da loja.

### O que a foto mostra e precisa aparecer

- Varal de lâmpadas quentes atravessando a calçada e contornando a marquise.
- Placa branca com PizzAry em preto e vermelho, traços verde e vermelho, e o telefone à direita.
- Balcão com azulejo estampado em ocre, creme e cinza-escuro.
- Pilhas de caixas de pizza sobre o balcão, à esquerda.
- Cozinha com luz branca e fria ao fundo.
- Mesas e cadeiras dobráveis de madeira avermelhada, piso de cimento e portão de ferro à direita.

### Luz

O contraste entre a rua **quente e escura** e a cozinha **fria e clara** conduz o filme. O cliente caminha para a luz. No forno, o calor volta e domina a cena.

### Cores

| Nome | Cor | Uso |
|---|---|---|
| Branco da placa | `#F7F8F6` | Papel do pedido, formulário, texto sobre a noite |
| Preto da marca | `#000000` | Texto, noite |
| Vermelho Ary | `#D3121B` | Ação principal, uma por tela |
| Verde da placa | `#17693A` | Item escolhido, confirmação |
| Lâmpada | `#FFB65C` | Só luz de cena, nunca botão ou texto |
| Azulejo | `#B4853F` | Só no material do balcão |

### Letra

Uma família só: **Archivo**, já usada no projeto, em arquivo variável. Larga e pesada nos títulos, parecida com a placa. Normal nos textos. Estreita e com números alinhados no papel do pedido. A Hepta Slab atual sai. A marca é sempre a arte original, nunca redesenhada com fonte.

### A peça central: o papel do pedido

**O papel que sai da impressora é a interface.** O atendente imprime o pedido em branco, a mão entrega ao pizzaiolo, e é nele que o cliente marca tamanho e sabores. O papel cresce a cada escolha, soma o valor e fica preso à vista até o fim. Não existem cartões, carrinho flutuante nem barra de etapas.

### Não fazer

- Low poly, aparência de brinquedo ou de plástico.
- Rosto de pessoas. Aparecem só mãos, antebraços e avental.
- Título de propaganda por cima da fachada. A placa já é o título.
- Rótulo pequeno em maiúsculas acima de título, grade de cartões iguais, vidro fosco, letra com degradê.
- Efeito que atrasa o pedido.

## 3. O filme

A rolagem move a câmera nas cenas 1 a 4. Da 5 em diante quem comanda são os toques do cliente. "Pular para o pedido" fica visível desde o primeiro segundo e leva direto à cena 5.

### Cena 0. A loja fechada

Fora do horário, o cliente encontra a pizzaria fechada, mas não sai sem ver o cardápio.

- **Quadro:** mesma rua e mesma câmera da cena 1. Porta de aço de enrolar abaixada, varal e placa apagados, mesas e cadeiras dobradas na parede. Das 6h às 18h, luz do dia; no resto, só a luz do poste.
- **Rolagem:** a câmera vai até o cardápio colado na porta, que se abre na tela. "Ver cardápio" abre direto.
- **Cardápio:** 77 sabores com ingredientes, busca, grupos e preço por tamanho. Só leitura.
- **Na hora de abrir:** a câmera volta para a calçada e as luzes acendem. Quem está lendo continua, e o pé do cardápio ganha "Fazer pedido".
- **Na hora de fechar:** a loja só fecha para quem está na calçada sem pizza escolhida.
- **Relógio:** vale a hora do Rio, não a do aparelho.

### Cena 1. A fachada

- **Quadro:** a loja vista da calçada, na altura dos olhos, como na foto. Lâmpadas balançam de leve, a cozinha tem movimento desfocado.
- **Celular:** enquadramento em pé, igual ao da foto. **Computador:** quadro mais largo, com as mesas nos dois lados.
- **Texto:** só a placa, "Fazer pedido" e "Role para entrar".
- **Som:** nenhum.

### Cena 2. Até o balcão

- A câmera passa entre as mesas, por baixo do varal. Uma cadeira desfocada cruza o primeiro plano e dá profundidade.
- A placa sai por cima do quadro. A luz muda de quente para fria.
- Para diante do azulejo, com as caixas à esquerda e a impressora no centro.

### Cena 3. O pedido é impresso

- Close na impressora de cupom. O papel sai conforme a rolagem: "PizzAry", "Pedido", e as linhas de tamanho e sabor **em branco**.
- A mão do atendente destaca o papel. O corte acontece no movimento da mão.

### Cena 4. Do atendente para o pizzaiolo

- A câmera segue o papel por cima do balcão. A mão de luva do pizzaiolo recebe e prende o papel na bancada.
- A câmera sobe e olha a bancada de cima, com farinha e uma bola de massa.
- O papel vira a interface: à direita no computador, embaixo no celular.

### Cena 5. O tamanho

| Tamanho | Diâmetro | Área em relação à Família |
|---|---|---|
| Família | 35 cm | referência |
| Super | 40 cm | cerca de 31% maior |
| Gigante | 45 cm | cerca de 65% maior |

- Ao tocar, a massa abre até o tamanho escolhido **em escala real**, comparada com a mão do pizzaiolo ao lado.
- Trocar o tamanho depois mantém os sabores.

### Cena 6. O sabor

- O cliente escolhe **inteira** ou **meio a meio**, depois o sabor. Em meio a meio, a metade que está sendo escolhida fica iluminada e a outra escurece um pouco.
- Ao tocar num sabor, as camadas caem na ordem da receita: molho, muçarela, recheio, tiras e finalização. O conjunto leva até 1,8 s e pode ser interrompido por outro toque.
- Trocar de sabor retira só o que muda. Se os dois têm molho e muçarela, a base fica.
- Cada metade respeita a linha do meio. Nenhum pedaço atravessa.
- Doces trocam a base: sai o molho, entra chocolate, doce de leite ou o que a receita pedir.

**Como achar um sabor entre 77**

- Duas abas: Salgadas (47) e Doces (30).
- Busca por nome ou ingrediente. "bacon" encontra Carioca, Frango caipira e todos os outros.
- Grupos nas salgadas: Da casa, Calabresa, Frango, Porco, Leves, Queijos, Peixes. Nas doces: Banana, Chocolate, Morango, Doce de leite e goiabada.
- Lista em linhas de papel: nome, ingredientes e preço. A pizza na bancada é a foto do sabor, então a lista não repete miniaturas.

### Cena 7. Mais uma pizza

- "Adicionar outra pizza" empurra a pronta para o lado e traz outra massa.
- A câmera recua para mostrar todas na bancada, lado a lado e em tamanho proporcional. O papel ganha uma linha por pizza e o total muda na hora.
- Tocar numa pizza da bancada, ou na linha dela no papel, volta a editá-la. Também dá para repetir ou remover.
- A cena mostra até 4 pizzas inteiras. Da quinta em diante, a bancada desliza de lado e o papel continua listando todas.

### Cena 8. O forno

- "Fechar pedido" tira o papel da frente e começa uma sequência de no máximo 7 s, com "Pular".
- As pizzas entram uma após a outra. Com 3 ou mais, a câmera acompanha a primeira e as outras entram em ritmo acelerado.
- A porta fecha com peso, a luz do fogo some da bancada e a cena para.
- O tipo de forno segue o da loja. **[confirmar]**

### Cena 9. Endereço e pagamento

- O papel volta ao lado do forno fechado, agora com os dados do cliente. O resumo das pizzas continua nele.
- **Receber em casa:** nome, telefone, rua, número, bairro, complemento. Paga na entrega.
- **Buscar na pizzaria:** nome e telefone. Paga no local.
- Cartão, Pix ou dinheiro. Em dinheiro, pergunta o troco. O site não cobra nem guarda dados de cartão.

### Cena 10. A entrega

- Ao enviar, a porta abre, a pizza sai assada, uma mão fecha a caixa e outra a entrega por cima do balcão.
- O WhatsApp abre com o pedido escrito. A tela avisa: **"Falta só apertar enviar no WhatsApp."**
- "Corrigir pedido" e "Fazer outro pedido" ficam disponíveis.

## 4. Como ter realismo sem pesar

**Decisão: o lugar é filmado ou renderizado antes. Só a pizza é montada ao vivo.** Desenhar a loja inteira em 3D no celular do cliente pesa mais e parece menos real.

| Parte | Técnica |
|---|---|
| Cenas 1 a 3 | Sequência pronta de imagens, avançada pela rolagem, com a câmera em velocidade constante |
| Cenas 4 e 10 | Vídeos curtos, em tempo real. As mãos nunca dependem da velocidade do dedo |
| Mãos | Dentro desses vídeos, com luva. A mão acelera e freia como a de uma pessoa, cada dedo no seu tempo |
| Bancada, massa e sabores | WebGL leve, visto de cima, com fotos recortadas e relevo |
| Papel, formulário e lista | HTML comum, com texto nítido e acessível |

O último quadro da cena 4 usa a mesma câmera e a mesma luz da bancada, para a troca com a pizza ao vivo não aparecer.

**De onde vêm as sequências**

1. **Padrão:** loja, balcão, impressora e mãos feitos no Blender, com a foto como referência de medidas, cor e luz.
2. **Melhor resultado:** filmar na própria loja, com celular em estabilizador, à noite. Cada cena pode ser trocada sozinha, sem mexer no resto do site.

### Limites de peso

São metas a medir, não resultados.

| Medida | Celular | Computador |
|---|---|---|
| Primeira imagem na tela, em 4G | até 2,5 s | até 1,5 s |
| Baixado até poder usar | até 1 MB | até 1,5 MB |
| Total até escolher o sabor | até 5 MB | até 9 MB |
| Fluidez em aparelho intermediário | 30 quadros/s ou mais | 60 quadros/s |
| Resposta ao toque | até 200 ms | até 200 ms |

### Regras

- Cada cena baixa enquanto o cliente está na anterior. Quem pula não baixa o que não viu.
- Celular recebe quadros em pé e menores, nunca os do computador reduzidos.
- Em repouso, a bancada para de ser redesenhada. Isso poupa bateria.
- Com economia de dados ligada ou rede lenta, cada cena vira uma foto parada.
- Com movimento reduzido no aparelho, as cenas trocam sem viagem de câmera.
- Sem WebGL, o papel funciona sozinho e o pedido é enviado normalmente.

## 5. Regras do pedido

- De 1 pizza em diante. Cada uma tem tamanho e um sabor inteiro ou dois meios.
- Meio a meio aceita dois sabores diferentes. Misturar salgado com doce: **[confirmar]**
- Preço da meia a meia: **[confirmar]**
- O total muda a cada toque e aparece sempre no papel. A taxa de entrega aparece como "a combinar" até haver uma regra.
- Atum acebolado com orégano tem acréscimo de R$ 2,99.
- Voltar, no navegador ou no celular, retorna uma etapa sem perder o pedido. Recarregar a página também não perde.
- "Super" e "Família" saem do nome dos sabores, porque agora são tamanhos. "Super Calabresa" em tamanho Família confundiria o cliente.

### Estados

| Situação | O que aparece |
|---|---|
| Cena ainda carregando | Primeiro quadro parado, já com "Fazer pedido" |
| Busca sem resultado | "Nenhum sabor com esse nome." e o botão "Ver todos" |
| Meio a meio com só uma metade | "Escolha a outra metade" no lugar de "Fechar pedido" |
| Sabor em falta | Nome riscado e "Hoje não tem", sem poder escolher |
| Loja fechada | Porta de aço abaixada e só o cardápio, para ler (cena 0). Quem já estava montando o pedido quando fechou continua nele, mas não envia |
| Campo errado | Mensagem junto do campo, dizendo como corrigir |
| WhatsApp não abriu | Botão "Abrir de novo" e "Copiar pedido" |

### Acessibilidade

- Tudo funciona por teclado e leitor de tela. Cada mudança na pizza é anunciada em texto.
- Áreas de toque de 44 px ou mais. Contraste mínimo de 4,5:1.
- O sabor escolhido é marcado por texto e forma, não só por cor.

## 6. O que muda no projeto atual

- **Fica:** Lenis, GSAP e ScrollTrigger; formulário, validação, mensagem do WhatsApp e botão voltar; a pizza com relevo e as 12 camadas que já existem.
- **Sai:** abertura dentro do forno, cenário de tijolos inventado, tamanhos de 25 e 30 cm, escolha de ingredientes avulsos, preços e bebidas de exemplo.
- **Entra:** cenas 1 a 4 e 10, papel como interface, 77 sabores, tamanhos 35, 40 e 45 cm, várias pizzas visíveis na bancada.

### Imagens de comida

As receitas usam 47 camadas. Já existem 12: molho, muçarela, calabresa, presunto, frango, bacon, tomate, cebola, pimentão, cogumelo, azeitona e manjericão. As tiras (Catupiry, cream cheese, cheddar, barbecue, chocolates, doce de leite e calda) usam o mesmo desenho com cor e brilho diferentes. Cada camada precisa da versão crua e da assada.

### Ordem de construção

1. Cardápio, regras e testes, com os 77 sabores.
2. Papel como interface e bancada com tamanhos, meio a meio e várias pizzas.
3. Uma cena de prova: **fachada até o balcão**, no celular. Ela valida realismo e peso antes de produzir as outras.
4. Impressora, mãos, forno e entrega.
5. Testes em celular físico, rede lenta e pedido completo.

Situação em 22/12/2026: 1 a 4 prontos, com as mãos (cenas 3 e 4) e a entrega (cena 10). O 5 ainda não foi feito em celular físico. Na cena 10, a tampa já aparece fechando, sem mostrar a pizza de dentro, porque o vídeo é o mesmo para todos os sabores.

### Pronto quando

- Os 77 sabores aparecem com as camadas certas, inteiros e em metade.
- Um pedido com 3 pizzas, uma delas meio a meio, chega ao WhatsApp com tamanhos, sabores e total corretos.
- Os limites de peso foram medidos em um celular Android intermediário de verdade.
- Alguém que conhece a loja reconhece a fachada sem ler a placa.

## 7. A confirmar com a pizzaria

**Impedem publicar**

1. **Preço** de Família, Super e Gigante, e quais sabores têm acréscimo além do atum.
2. **Meia a meia:** cobra pelo sabor mais caro ou pela média?
3. **WhatsApp:** definido, (21) 97009-2363.
4. **Entrega:** bairros atendidos e taxa. Horário definido: todos os dias, das 17h30 às 23h30.

**Mudam o visual**

5. **Forno:** a lenha, a gás ou de esteira? Uma foto dele e outra do balcão com luz ajudam muito.
6. **Marca:** arquivo original da placa. A logo enviada antes tem gorro de Natal; ela fica só em dezembro?
7. **Filmagem:** dá para filmar na loja, ou seguimos com Blender?

**Mudam o cardápio**

8. Os doces existem nos três tamanhos? Pode misturar salgado e doce na mesma pizza?
9. Há bebidas, bordas ou adicionais? Não foram citados, então ficam fora.
10. **Receitas em que o texto não cita molho ou muçarela.** Segui o texto ao pé da letra:
    - Sem molho: Calabresa simples, Os Três Porquinhos e Quatro queijos.
    - Sem muçarela: Calabralho, Catuperone e Cogumelos com cebola, orégano e alho.
11. "Chocolate preto", em Ovomaltine black e Prestígio, é o mesmo chocolate ao leite?
12. Doce de leite com coco veio sem descrição.
13. Dr. Alex Gloss cita nome e endereço da clínica. Ele autorizou aparecer no site? A descrição também é longa para a lista.
14. "Fit e saudável" aparece em 4 sabores. Sugiro trocar por "Leve", porque é promessa de saúde sem dado que a sustente.

## 8. Cardápio

Descrições enviadas pela pizzaria, com correção só de espaços, "cream cheese" e "muçarela". Maiúsculas, acentos e erros como "Vc Vai Disser" continuam e precisam de revisão antes de publicar. Em Choconinho, li "Chocolate e leite" como "chocolate ao leite". A coluna de camadas é a receita visual que o site monta. `*` entra depois do forno.

### Salgadas (47)

| Sabor | Grupo | Descrição | Camadas, de baixo para cima |
|---|---|---|---|
| Atum acebolado com orégano | Peixes | Molho exclusivo do chefe Ary, muçarela, atum acebolado e orégano | molho, muçarela, atum, cebola, orégano |
| Brasileira | Da casa | Molho especial do chefe Ary, muçarela, calabresa, presunto, ovos e azeitonas todos bem fatiados sobre o queijo | molho, muçarela, calabresa, presunto, ovo, azeitona |
| Brasileira especial | Da casa | Molho especial do chefe Ary, muçarela, calabresa, presunto e ovos tudo picados e com tiras de Catupiry | molho, muçarela, calabresa picada, presunto picado, ovo picado, Catupiry em tiras |
| Brasileira light | Leves | Molho exclusivo do chefe Ary, muçarela, peito de peru, azeitonas e ovos. Fit e Saudável | molho, muçarela, peito de peru, azeitona, ovo |
| Bacon com ovos | Porco | Molho exclusivo do chefe Ary, muçarela, bacon e ovos | molho, muçarela, bacon, ovo |
| Calabresa simples | Calabresa | Colocado sobre o queijo, fatias finas de calabresa, nesse sabor não leva cebola e orégano. | muçarela, calabresa |
| Calabresa acebolada com orégano | Calabresa | Molho exclusivo do chefe Ary, muçarela, calabresa, cebola e orégano. | molho, muçarela, calabresa, cebola, orégano |
| Calabresa com Catupiry Original | Calabresa | Molho exclusivo do chefe Ary, muçarela, calabresa e Catupiry Original | molho, muçarela, calabresa, Catupiry em tiras |
| Calabresa com cream cheese | Calabresa | Molho exclusivo do chefe Ary, muçarela, calabresa e Cream cheese | molho, muçarela, calabresa, cream cheese em tiras |
| Calabresa especial | Calabresa | Molho especial do chefe Ary, muçarela com calabresa picada e cream cheese. | molho, muçarela, calabresa picada, cream cheese em tiras |
| Calabralho | Calabresa | Molho exclusivo do chefe ary, calabresa, parmesão e alho | molho, calabresa, parmesão, alho |
| Cala Crispy | Calabresa | Molho exclusivo do chefe Ary, muçarela, calabresa e cebola crispy. | molho, muçarela, calabresa, cebola crispy |
| Catuperone | Porco | Molho exclusivo do chefe Ary, Peperone e Catupiry. | molho, peperone, Catupiry em tiras |
| Carioca | Calabresa | Molho exclusivo do chefe Ary, muçarela, calabresa acebolada com bacon e azeitonas | molho, muçarela, calabresa, cebola, bacon, azeitona |
| Cogumelos com cebola, orégano e alho | Leves | Molho exclusivo do chefe Ary, cogumelos fatiados, cebolas, orégano alho. Fit E Saudável | molho, cogumelo, cebola, orégano, alho |
| Catupiry ao alho | Queijos | Molho do chefe Ary, muçarela, Catupiry e alho | molho, muçarela, Catupiry em tiras, alho |
| Os Três Porquinhos | Porco | Colocado sobre o queijo muçarela, presunto, lombo e bacon em cubos | muçarela, presunto, lombo, bacon em cubos |
| Dr. Alex Gloss | Da casa | Apresentamos a 'Sabor Doutor Dr. Alex Gloss', uma das estrelas da categoria 'Sabores de Pizza do Chef Ary'. Este é o sabor preferido e consumido há décadas pelo renomado veterinário Dr. Alex Gloss, apaixonado pela arte de cuidar dos seus pets na sua clínica 24 horas localizada na Av. Meriti 1728 ao lado do graça da vila. A composição dessa pizza inclui um molho especial do Chef Ary, que harmoniza perfeitamente com a generosa camada de muçarela. A calabresa acebolada adiciona um sabor marcante ao prato, complementado por deliciosos ovos cozidos fatiados. O toque final fica por conta do orégano e do alho granulado, que finalizam essa obra culinária com um sabor inigualável. Experimente e sinta o sabor que conquistou o paladar do Dr. Alex Gloss! | molho, muçarela, calabresa, cebola, ovo, orégano, alho |
| Presunto com orégano | Porco | Molho do chefe Ary, muçarela, presunto com orégano | molho, muçarela, presunto, orégano |
| Frango com Catupiry | Frango | Molho exclusivo do chefe Ary, muçarela, frango desfiado, Catupiry | molho, muçarela, frango, Catupiry em tiras |
| Frango aos 4 queijos | Frango | Molho exclusivo do chefe Ary, muçarela, frango desfiado, gorgonzola, provolone e Catupiry | molho, muçarela, frango, gorgonzola, provolone, Catupiry em tiras |
| Frango aos 5 queijos | Frango | Mais novo lançamento do chefe Ary, delicioso molho exclusivo do chefe, queijo muçarela, frango desfiado rica, provolone e gorgonzola colocados sob o frango e tiras do cheddar e Catupiry | molho, muçarela, provolone, gorgonzola, frango, cheddar em tiras, Catupiry em tiras |
| Frango com cream cheese | Frango | Molho exclusivo do chefe Ary, muçarela, frango desfiado com cream cheese | molho, muçarela, frango, cream cheese em tiras |
| Frango caipira | Frango | Molho exclusivo do chefe Ary, muçarela, frango acebolado, bacon, orégano, alho e Catupiry | molho, muçarela, frango, cebola, bacon, orégano, alho, Catupiry em tiras |
| Frango BBC | Frango | Molho especial do chefe Ary, muçarela, frango desfiado, bacon, tiras de barbecue e Catupiry | molho, muçarela, frango, bacon, barbecue em tiras, Catupiry em tiras |
| Lombo com Catupiry | Porco | Molho exclusivo Do Chefe Ary, Muçarela, Lombo e Catupiry | molho, muçarela, lombo, Catupiry em tiras |
| Lombo com cream cheese | Porco | Molho especial do chefe Ary, muçarela com fatias de lombo e tiras de cream cheese. | molho, muçarela, lombo, cream cheese em tiras |
| Lombo com cheddar | Porco | Molho especial do chefe Ary, muçarela com fatias de lombo e tiras de cheddar | molho, muçarela, lombo, cheddar em tiras |
| Muçarela | Queijos | Molho exclusivo do chefe Ary e queijo 100% muçarela | molho, muçarela |
| Marguerita | Leves | Molho exclusivo do chefe Ary, muçarela, tomates com e manjericão fresco | molho, muçarela, tomate, manjericão |
| Marguerita especial | Leves | Massa padrão chefe Ary, molho especial, muçarela, tomates em rodelas, cream cheese sobre os tomates e manjericão | molho, muçarela, tomate, cream cheese em tiras, manjericão |
| Mixta | Calabresa | Molho exclusivo do chefe Ary, Muçarela, calabresa e presunto fatiados. | molho, muçarela, calabresa, presunto |
| Portuguesa | Da casa | Molho exclusivo do chefe Ary, muçarela, calabresa, presunto, cebola, tomate, pimentão, ovos e azeitonas. | molho, muçarela, calabresa, presunto, cebola, tomate, pimentão, ovo, azeitona |
| Portuguesa light | Leves | Molho exclusivo do chefe Ary, muçarela, peito de peru, cebola, tomate, pimentão, azeitonas e ovos. Fit E Saudável | molho, muçarela, peito de peru, cebola, tomate, pimentão, azeitona, ovo |
| Portuguesa com cream cheese | Da casa | Molho, muçarela, calabresa, presunto, cebola, tomate, pimentão, ovos, azeitonas e tiras de cream cheese | molho, muçarela, calabresa, presunto, cebola, tomate, pimentão, ovo, azeitona, cream cheese em tiras |
| Peito de peru com Catupiry | Leves | Molho exclusivo do chefe Ary, muçarela, Peito Peru e Catupiry | molho, muçarela, peito de peru, Catupiry em tiras |
| Peito de peru com cream cheese | Leves | Molho especial do chefe Ary, muçarela com fatias de peito de peru e tiras de cream cheese | molho, muçarela, peito de peru, cream cheese em tiras |
| Peito de peru com cheddar | Leves | Molho especial do chefe Ary, muçarela com fatias de peito de peru com cheddar | molho, muçarela, peito de peru, cheddar em tiras |
| Pizza Ary | Da casa | Apresentamos o 'Sabor Pizza Ary', uma criação exclusiva do nosso renomado Chef Ary. Este prato é uma homenagem à autêntica pizza italiana, ricamente coberta com muçarela derretida e suculento presunto de qualidade superior. Para um toque inovador, acrescentamos ovos picados, oferecendo um sabor surpreendentemente agradável. A finalização com cebolas crocantes traz um contraste de texturas delicioso, enquanto o orégano selecionado acrescenta um aroma irresistível. Uma experiência gastronômica única, repleta de sabor e tradição, aguarda você no 'Sabor Pizza Ary'. | molho, muçarela, presunto, ovo picado, cebola crispy, orégano |
| Pizza Ary especial | Da casa | Molho especial do chefe Ary, muçarela, presunto e ovos picados, tiras de Catupiry e cebola crispy. | molho, muçarela, presunto picado, ovo picado, Catupiry em tiras, cebola crispy |
| P de Pizza | Da casa | Molho especial do chefe Ary, muçarela, calabresa, presunto, bacon e ovos cozidos tudo picadinho e tiras de Catupiry. | molho, muçarela, calabresa picada, presunto picado, bacon, ovo picado, Catupiry em tiras |
| Peperone | Porco | Molho exclusivo do chefe Ary, muçarela, e rodelas fina de Peperone. | molho, muçarela, peperone |
| Peperone com cream cheese | Porco | Molho exclusivo do chefe Ary, muçarela e Peperone e Cream cheese | molho, muçarela, peperone, cream cheese em tiras |
| Sardinha acebolada com orégano | Peixes | Molho exclusivo do chefe Ary, muçarela com sardinha e cebola por cima | molho, muçarela, sardinha, cebola, orégano |
| Vegetariana | Leves | Molho exclusivo do chefe Ary, muçarela, cebola, tomate, pimentão, ovos e azeitonas. Fit E Saudável | molho, muçarela, cebola, tomate, pimentão, ovo, azeitona |
| Quatro queijos | Queijos | Muçarela, provolone ralado com mais puro gorgonzola e finalizando o Catupiry | muçarela, provolone, gorgonzola, Catupiry em tiras |
| Cinco queijos | Queijos | Molho especial do chefe Ary, muçarela, provolone, gorgonzola, Catupiry e cheddar. | molho, muçarela, provolone, gorgonzola, Catupiry em tiras, cheddar em tiras |

### Doces (30)

| Sabor | Grupo | Descrição | Camadas, de baixo para cima |
|---|---|---|---|
| Banoffe | Banana | Uma Polvilhada De Muçarela Ralada Sobre A Massa, Fatias De Banana, Tiras Chocolate Branco Flambado Ao Sair Do Forno Tiras De Doce De Leite itambé e Paçoca Triturada, Vc Vai Disser Assim! Chefe Ary Vc É Fera. | muçarela, banana, chocolate branco, doce de leite*, paçoca* |
| Cheesecake | Morango | Tiras de cream cheese, tiras de chocolate branco flambado, e tiras de calda de morango. | cream cheese em tiras, chocolate branco, calda de morango |
| Banana | Banana | Queijo sobre a massa, fatias de banana, canela com açucar. | muçarela, banana, canela com açúcar |
| Banana com chocolate | Banana | Queijo sobre a massa, fatias de banana, canela com açucar, e tiras de chocolate ao leite | muçarela, banana, canela com açúcar, chocolate ao leite |
| Banana two leite | Banana | Um pouco de queijo, fatias de banana, canela com açucar, tiras de chocolate ao leite e doce de leite itambé | muçarela, banana, canela com açúcar, chocolate ao leite, doce de leite |
| Banana com doce de leite Itambé | Banana | Queijo sobre a massa, fatias de banana, canela com açúcar, e tiras de doce de leite itambé | muçarela, banana, canela com açúcar, doce de leite |
| Banana Ary | Banana | Fatias de banana com um pouco de canela com açúcar e chocolate branco flambado, conhecida como banana nevada, fica show | banana, canela com açúcar, chocolate branco |
| Banana Ary especial | Banana | Um pouco de queijo, fatias de banana com canela e açúcar, chocolate branco flambado e doce de leite itambé | muçarela, banana, canela com açúcar, chocolate branco, doce de leite |
| Banana Ary 2.0 | Banana | Um pouco de queijo, fatias de banana com canela e açúcar, chocolate branco flambado e chocolate ao leite. | muçarela, banana, canela com açúcar, chocolate branco, chocolate ao leite |
| Choconinho | Chocolate | Chocolate e leite e Ninho em pó | chocolate ao leite, Ninho em pó |
| Moranguinho | Morango | Chocolate branco, morango e leite em pó Ninho. | chocolate branco, morango, Ninho em pó |
| Chocodoim | Chocolate | Chocolate Ao Leite Com Amendoim | chocolate ao leite, amendoim |
| White morango | Morango | Chocolate branco com fatias de morango | chocolate branco, morango |
| Morango com chocolate ao leite | Morango | Chocolate ao leite e fatias morango | chocolate ao leite, morango |
| Tentação | Morango | Chocolate ao leite, fatias de morango e amendoim. | chocolate ao leite, morango, amendoim |
| Oreo white | Chocolate | Chocolate branco com biscoito Oreo | chocolate branco, Oreo |
| Oreo black | Chocolate | Chocolate ao leite com biscoito Oreo | chocolate ao leite, Oreo |
| Ovomaltine black | Chocolate | Chocolate preto com Ovomaltine | chocolate ao leite, Ovomaltine |
| Ovomaltine white | Chocolate | Chocolate branco com Ovomaltine. | chocolate branco, Ovomaltine |
| Paçoca | Doce de leite e goiabada | Doce de leite itambé com paçoca | doce de leite, paçoca |
| Romeu e Julieta | Doce de leite e goiabada | Catupiry com goiabada predileta | Catupiry em tiras, goiabada |
| Muçarela com goiabada | Doce de leite e goiabada | Queijo muçarela e goiabada | muçarela, goiabada |
| Black white | Chocolate | Chocolate ao leite e branco | chocolate ao leite, chocolate branco |
| Chocolate | Chocolate | Chocolate ao leite | chocolate ao leite |
| Chocolate branco | Chocolate | Chocolate branco | chocolate branco |
| Beijinho | Chocolate | Chocolate branco e coco flocado | chocolate branco, coco |
| Prestígio | Chocolate | Chocolate preto com coco flocado | chocolate ao leite, coco |
| Doce de leite com coco | Doce de leite e goiabada | (sem descrição) | doce de leite, coco |
| Confete white | Chocolate | Chocolate branco com Confete | chocolate branco, confete |
| Confete | Chocolate | Chocolate ao leite com Confete | chocolate ao leite, confete |
