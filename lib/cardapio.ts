// ATENÇÃO: os preços dos três tamanhos são EXEMPLOS. Troque pelos reais e mude PRECOS_DE_EXEMPLO para false.
import type { CamadaId } from "./camadas.ts";

export const PRECOS_DE_EXEMPLO = true;

// Só dígitos, com país e DDD. Defina em .env.local: NEXT_PUBLIC_WHATSAPP=55DDDNUMERO
export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP ?? "";

// Como cobrar a pizza meio a meio: "maior" cobra pelo sabor mais caro, "media" pela média dos dois. Falta a pizzaria confirmar.
export const REGRA_DO_MEIO: "maior" | "media" = "maior";

// Horas de abrir e fechar por dia, de domingo a sábado; null no dia em que não abre. Fechar depois da meia-noite: 25 = 1h.
// Enquanto HORARIO for null, o site aceita pedido a qualquer hora.
export type Horario = ([abre: number, fecha: number] | null)[];
export const HORARIO: Horario | null = Array(7).fill([17.5, 23.5]); // todos os dias, das 17h30 às 23h30

export const tamanhos = [
  { id: "familia", nome: "Família", cm: 35, preco: 5990 },
  { id: "super", nome: "Super", cm: 40, preco: 6990 },
  { id: "gigante", nome: "Gigante", cm: 45, preco: 7990 },
] as const;
export type TamanhoId = (typeof tamanhos)[number]["id"];

export type Tipo = "salgada" | "doce";
// camadas: de baixo para cima. depois: as que entram com a pizza já assada. extra: acréscimo em centavos. falta: "Hoje não tem".
export type Sabor = { id: string; nome: string; grupo: string; camadas: CamadaId[]; depois?: CamadaId[]; extra?: number; falta?: boolean; descricao: string };

export const salgadas: Sabor[] = [
  { id: "atum-acebolado-com-oregano", nome: "Atum acebolado com orégano", grupo: "Peixes", camadas: ["molho", "mucarela", "atum", "cebola", "oregano"], extra: 299, descricao: "Molho exclusivo do chefe Ary, muçarela, atum acebolado e orégano" },
  { id: "brasileira", nome: "Brasileira", grupo: "Da casa", camadas: ["molho", "mucarela", "calabresa", "presunto", "ovo", "azeitona"], descricao: "Molho especial do chefe Ary, muçarela, calabresa, presunto, ovos e azeitonas todos bem fatiados sobre o queijo" },
  { id: "brasileira-especial", nome: "Brasileira especial", grupo: "Da casa", camadas: ["molho", "mucarela", "calabresa-picada", "presunto-picado", "ovo-picado", "catupiry"], descricao: "Molho especial do chefe Ary, muçarela, calabresa, presunto e ovos tudo picados e com tiras de Catupiry" },
  { id: "brasileira-light", nome: "Brasileira light", grupo: "Leves", camadas: ["molho", "mucarela", "peito-de-peru", "azeitona", "ovo"], descricao: "Molho exclusivo do chefe Ary, muçarela, peito de peru, azeitonas e ovos. Fit e Saudável" },
  { id: "bacon-com-ovos", nome: "Bacon com ovos", grupo: "Porco", camadas: ["molho", "mucarela", "bacon", "ovo"], descricao: "Molho exclusivo do chefe Ary, muçarela, bacon e ovos" },
  { id: "calabresa-simples", nome: "Calabresa simples", grupo: "Calabresa", camadas: ["mucarela", "calabresa"], descricao: "Colocado sobre o queijo, fatias finas de calabresa, nesse sabor não leva cebola e orégano." },
  { id: "calabresa-acebolada-com-oregano", nome: "Calabresa acebolada com orégano", grupo: "Calabresa", camadas: ["molho", "mucarela", "calabresa", "cebola", "oregano"], descricao: "Molho exclusivo do chefe Ary, muçarela, calabresa, cebola e orégano." },
  { id: "calabresa-com-catupiry-original", nome: "Calabresa com Catupiry Original", grupo: "Calabresa", camadas: ["molho", "mucarela", "calabresa", "catupiry"], descricao: "Molho exclusivo do chefe Ary, muçarela, calabresa e Catupiry Original" },
  { id: "calabresa-com-cream-cheese", nome: "Calabresa com cream cheese", grupo: "Calabresa", camadas: ["molho", "mucarela", "calabresa", "cream-cheese"], descricao: "Molho exclusivo do chefe Ary, muçarela, calabresa e Cream cheese" },
  { id: "calabresa-especial", nome: "Calabresa especial", grupo: "Calabresa", camadas: ["molho", "mucarela", "calabresa-picada", "cream-cheese"], descricao: "Molho especial do chefe Ary, muçarela com calabresa picada e cream cheese." },
  { id: "calabralho", nome: "Calabralho", grupo: "Calabresa", camadas: ["molho", "calabresa", "parmesao", "alho"], descricao: "Molho exclusivo do chefe ary, calabresa, parmesão e alho" },
  { id: "cala-crispy", nome: "Cala Crispy", grupo: "Calabresa", camadas: ["molho", "mucarela", "calabresa", "cebola-crispy"], descricao: "Molho exclusivo do chefe Ary, muçarela, calabresa e cebola crispy." },
  { id: "catuperone", nome: "Catuperone", grupo: "Porco", camadas: ["molho", "peperone", "catupiry"], descricao: "Molho exclusivo do chefe Ary, Peperone e Catupiry." },
  { id: "carioca", nome: "Carioca", grupo: "Calabresa", camadas: ["molho", "mucarela", "calabresa", "cebola", "bacon", "azeitona"], descricao: "Molho exclusivo do chefe Ary, muçarela, calabresa acebolada com bacon e azeitonas" },
  { id: "cogumelos-com-cebola-oregano-e-alho", nome: "Cogumelos com cebola, orégano e alho", grupo: "Leves", camadas: ["molho", "cogumelo", "cebola", "oregano", "alho"], descricao: "Molho exclusivo do chefe Ary, cogumelos fatiados, cebolas, orégano alho. Fit E Saudável" },
  { id: "catupiry-ao-alho", nome: "Catupiry ao alho", grupo: "Queijos", camadas: ["molho", "mucarela", "catupiry", "alho"], descricao: "Molho do chefe Ary, muçarela, Catupiry e alho" },
  { id: "os-tres-porquinhos", nome: "Os Três Porquinhos", grupo: "Porco", camadas: ["mucarela", "presunto", "lombo", "bacon-em-cubos"], descricao: "Colocado sobre o queijo muçarela, presunto, lombo e bacon em cubos" },
  { id: "dr-alex-gloss", nome: "Dr. Alex Gloss", grupo: "Da casa", camadas: ["molho", "mucarela", "calabresa", "cebola", "ovo", "oregano", "alho"], descricao: "Apresentamos a 'Sabor Doutor Dr. Alex Gloss', uma das estrelas da categoria 'Sabores de Pizza do Chef Ary'. Este é o sabor preferido e consumido há décadas pelo renomado veterinário Dr. Alex Gloss, apaixonado pela arte de cuidar dos seus pets na sua clínica 24 horas localizada na Av. Meriti 1728 ao lado do graça da vila. A composição dessa pizza inclui um molho especial do Chef Ary, que harmoniza perfeitamente com a generosa camada de muçarela. A calabresa acebolada adiciona um sabor marcante ao prato, complementado por deliciosos ovos cozidos fatiados. O toque final fica por conta do orégano e do alho granulado, que finalizam essa obra culinária com um sabor inigualável. Experimente e sinta o sabor que conquistou o paladar do Dr. Alex Gloss!" },
  { id: "presunto-com-oregano", nome: "Presunto com orégano", grupo: "Porco", camadas: ["molho", "mucarela", "presunto", "oregano"], descricao: "Molho do chefe Ary, muçarela, presunto com orégano" },
  { id: "frango-com-catupiry", nome: "Frango com Catupiry", grupo: "Frango", camadas: ["molho", "mucarela", "frango", "catupiry"], descricao: "Molho exclusivo do chefe Ary, muçarela, frango desfiado, Catupiry" },
  { id: "frango-aos-4-queijos", nome: "Frango aos 4 queijos", grupo: "Frango", camadas: ["molho", "mucarela", "frango", "gorgonzola", "provolone", "catupiry"], descricao: "Molho exclusivo do chefe Ary, muçarela, frango desfiado, gorgonzola, provolone e Catupiry" },
  { id: "frango-aos-5-queijos", nome: "Frango aos 5 queijos", grupo: "Frango", camadas: ["molho", "mucarela", "provolone", "gorgonzola", "frango", "cheddar", "catupiry"], descricao: "Mais novo lançamento do chefe Ary, delicioso molho exclusivo do chefe, queijo muçarela, frango desfiado rica, provolone e gorgonzola colocados sob o frango e tiras do cheddar e Catupiry" },
  { id: "frango-com-cream-cheese", nome: "Frango com cream cheese", grupo: "Frango", camadas: ["molho", "mucarela", "frango", "cream-cheese"], descricao: "Molho exclusivo do chefe Ary, muçarela, frango desfiado com cream cheese" },
  { id: "frango-caipira", nome: "Frango caipira", grupo: "Frango", camadas: ["molho", "mucarela", "frango", "cebola", "bacon", "oregano", "alho", "catupiry"], descricao: "Molho exclusivo do chefe Ary, muçarela, frango acebolado, bacon, orégano, alho e Catupiry" },
  { id: "frango-bbc", nome: "Frango BBC", grupo: "Frango", camadas: ["molho", "mucarela", "frango", "bacon", "barbecue", "catupiry"], descricao: "Molho especial do chefe Ary, muçarela, frango desfiado, bacon, tiras de barbecue e Catupiry" },
  { id: "lombo-com-catupiry", nome: "Lombo com Catupiry", grupo: "Porco", camadas: ["molho", "mucarela", "lombo", "catupiry"], descricao: "Molho exclusivo Do Chefe Ary, Muçarela, Lombo e Catupiry" },
  { id: "lombo-com-cream-cheese", nome: "Lombo com cream cheese", grupo: "Porco", camadas: ["molho", "mucarela", "lombo", "cream-cheese"], descricao: "Molho especial do chefe Ary, muçarela com fatias de lombo e tiras de cream cheese." },
  { id: "lombo-com-cheddar", nome: "Lombo com cheddar", grupo: "Porco", camadas: ["molho", "mucarela", "lombo", "cheddar"], descricao: "Molho especial do chefe Ary, muçarela com fatias de lombo e tiras de cheddar" },
  { id: "mucarela", nome: "Muçarela", grupo: "Queijos", camadas: ["molho", "mucarela"], descricao: "Molho exclusivo do chefe Ary e queijo 100% muçarela" },
  { id: "marguerita", nome: "Marguerita", grupo: "Leves", camadas: ["molho", "mucarela", "tomate", "manjericao"], descricao: "Molho exclusivo do chefe Ary, muçarela, tomates com e manjericão fresco" },
  { id: "marguerita-especial", nome: "Marguerita especial", grupo: "Leves", camadas: ["molho", "mucarela", "tomate", "cream-cheese", "manjericao"], descricao: "Massa padrão chefe Ary, molho especial, muçarela, tomates em rodelas, cream cheese sobre os tomates e manjericão" },
  { id: "mixta", nome: "Mixta", grupo: "Calabresa", camadas: ["molho", "mucarela", "calabresa", "presunto"], descricao: "Molho exclusivo do chefe Ary, Muçarela, calabresa e presunto fatiados." },
  { id: "portuguesa", nome: "Portuguesa", grupo: "Da casa", camadas: ["molho", "mucarela", "calabresa", "presunto", "cebola", "tomate", "pimentao", "ovo", "azeitona"], descricao: "Molho exclusivo do chefe Ary, muçarela, calabresa, presunto, cebola, tomate, pimentão, ovos e azeitonas." },
  { id: "portuguesa-light", nome: "Portuguesa light", grupo: "Leves", camadas: ["molho", "mucarela", "peito-de-peru", "cebola", "tomate", "pimentao", "azeitona", "ovo"], descricao: "Molho exclusivo do chefe Ary, muçarela, peito de peru, cebola, tomate, pimentão, azeitonas e ovos. Fit E Saudável" },
  { id: "portuguesa-com-cream-cheese", nome: "Portuguesa com cream cheese", grupo: "Da casa", camadas: ["molho", "mucarela", "calabresa", "presunto", "cebola", "tomate", "pimentao", "ovo", "azeitona", "cream-cheese"], descricao: "Molho, muçarela, calabresa, presunto, cebola, tomate, pimentão, ovos, azeitonas e tiras de cream cheese" },
  { id: "peito-de-peru-com-catupiry", nome: "Peito de peru com Catupiry", grupo: "Leves", camadas: ["molho", "mucarela", "peito-de-peru", "catupiry"], descricao: "Molho exclusivo do chefe Ary, muçarela, Peito Peru e Catupiry" },
  { id: "peito-de-peru-com-cream-cheese", nome: "Peito de peru com cream cheese", grupo: "Leves", camadas: ["molho", "mucarela", "peito-de-peru", "cream-cheese"], descricao: "Molho especial do chefe Ary, muçarela com fatias de peito de peru e tiras de cream cheese" },
  { id: "peito-de-peru-com-cheddar", nome: "Peito de peru com cheddar", grupo: "Leves", camadas: ["molho", "mucarela", "peito-de-peru", "cheddar"], descricao: "Molho especial do chefe Ary, muçarela com fatias de peito de peru com cheddar" },
  { id: "pizza-ary", nome: "Pizza Ary", grupo: "Da casa", camadas: ["molho", "mucarela", "presunto", "ovo-picado", "cebola-crispy", "oregano"], descricao: "Apresentamos o 'Sabor Pizza Ary', uma criação exclusiva do nosso renomado Chef Ary. Este prato é uma homenagem à autêntica pizza italiana, ricamente coberta com muçarela derretida e suculento presunto de qualidade superior. Para um toque inovador, acrescentamos ovos picados, oferecendo um sabor surpreendentemente agradável. A finalização com cebolas crocantes traz um contraste de texturas delicioso, enquanto o orégano selecionado acrescenta um aroma irresistível. Uma experiência gastronômica única, repleta de sabor e tradição, aguarda você no 'Sabor Pizza Ary'." },
  { id: "pizza-ary-especial", nome: "Pizza Ary especial", grupo: "Da casa", camadas: ["molho", "mucarela", "presunto-picado", "ovo-picado", "catupiry", "cebola-crispy"], descricao: "Molho especial do chefe Ary, muçarela, presunto e ovos picados, tiras de Catupiry e cebola crispy." },
  { id: "p-de-pizza", nome: "P de Pizza", grupo: "Da casa", camadas: ["molho", "mucarela", "calabresa-picada", "presunto-picado", "bacon", "ovo-picado", "catupiry"], descricao: "Molho especial do chefe Ary, muçarela, calabresa, presunto, bacon e ovos cozidos tudo picadinho e tiras de Catupiry." },
  { id: "peperone", nome: "Peperone", grupo: "Porco", camadas: ["molho", "mucarela", "peperone"], descricao: "Molho exclusivo do chefe Ary, muçarela, e rodelas fina de Peperone." },
  { id: "peperone-com-cream-cheese", nome: "Peperone com cream cheese", grupo: "Porco", camadas: ["molho", "mucarela", "peperone", "cream-cheese"], descricao: "Molho exclusivo do chefe Ary, muçarela e Peperone e Cream cheese" },
  { id: "sardinha-acebolada-com-oregano", nome: "Sardinha acebolada com orégano", grupo: "Peixes", camadas: ["molho", "mucarela", "sardinha", "cebola", "oregano"], descricao: "Molho exclusivo do chefe Ary, muçarela com sardinha e cebola por cima" },
  { id: "vegetariana", nome: "Vegetariana", grupo: "Leves", camadas: ["molho", "mucarela", "cebola", "tomate", "pimentao", "ovo", "azeitona"], descricao: "Molho exclusivo do chefe Ary, muçarela, cebola, tomate, pimentão, ovos e azeitonas. Fit E Saudável" },
  { id: "quatro-queijos", nome: "Quatro queijos", grupo: "Queijos", camadas: ["mucarela", "provolone", "gorgonzola", "catupiry"], descricao: "Muçarela, provolone ralado com mais puro gorgonzola e finalizando o Catupiry" },
  { id: "cinco-queijos", nome: "Cinco queijos", grupo: "Queijos", camadas: ["molho", "mucarela", "provolone", "gorgonzola", "catupiry", "cheddar"], descricao: "Molho especial do chefe Ary, muçarela, provolone, gorgonzola, Catupiry e cheddar." },
];

export const doces: Sabor[] = [
  { id: "banoffe", nome: "Banoffe", grupo: "Banana", camadas: ["mucarela", "banana", "chocolate-branco", "doce-de-leite", "pacoca"], depois: ["doce-de-leite", "pacoca"], descricao: "Uma Polvilhada De Muçarela Ralada Sobre A Massa, Fatias De Banana, Tiras Chocolate Branco Flambado Ao Sair Do Forno Tiras De Doce De Leite itambé e Paçoca Triturada, Vc Vai Disser Assim! Chefe Ary Vc É Fera." },
  { id: "cheesecake", nome: "Cheesecake", grupo: "Morango", camadas: ["cream-cheese", "chocolate-branco", "calda-de-morango"], descricao: "Tiras de cream cheese, tiras de chocolate branco flambado, e tiras de calda de morango." },
  { id: "banana", nome: "Banana", grupo: "Banana", camadas: ["mucarela", "banana", "canela"], descricao: "Queijo sobre a massa, fatias de banana, canela com açucar." },
  { id: "banana-com-chocolate", nome: "Banana com chocolate", grupo: "Banana", camadas: ["mucarela", "banana", "canela", "chocolate-ao-leite"], descricao: "Queijo sobre a massa, fatias de banana, canela com açucar, e tiras de chocolate ao leite" },
  { id: "banana-two-leite", nome: "Banana two leite", grupo: "Banana", camadas: ["mucarela", "banana", "canela", "chocolate-ao-leite", "doce-de-leite"], descricao: "Um pouco de queijo, fatias de banana, canela com açucar, tiras de chocolate ao leite e doce de leite itambé" },
  { id: "banana-com-doce-de-leite-itambe", nome: "Banana com doce de leite Itambé", grupo: "Banana", camadas: ["mucarela", "banana", "canela", "doce-de-leite"], descricao: "Queijo sobre a massa, fatias de banana, canela com açúcar, e tiras de doce de leite itambé" },
  { id: "banana-ary", nome: "Banana Ary", grupo: "Banana", camadas: ["banana", "canela", "chocolate-branco"], descricao: "Fatias de banana com um pouco de canela com açúcar e chocolate branco flambado, conhecida como banana nevada, fica show" },
  { id: "banana-ary-especial", nome: "Banana Ary especial", grupo: "Banana", camadas: ["mucarela", "banana", "canela", "chocolate-branco", "doce-de-leite"], descricao: "Um pouco de queijo, fatias de banana com canela e açúcar, chocolate branco flambado e doce de leite itambé" },
  { id: "banana-ary-2-0", nome: "Banana Ary 2.0", grupo: "Banana", camadas: ["mucarela", "banana", "canela", "chocolate-branco", "chocolate-ao-leite"], descricao: "Um pouco de queijo, fatias de banana com canela e açúcar, chocolate branco flambado e chocolate ao leite." },
  { id: "choconinho", nome: "Choconinho", grupo: "Chocolate", camadas: ["chocolate-ao-leite", "ninho"], descricao: "Chocolate e leite e Ninho em pó" },
  { id: "moranguinho", nome: "Moranguinho", grupo: "Morango", camadas: ["chocolate-branco", "morango", "ninho"], descricao: "Chocolate branco, morango e leite em pó Ninho." },
  { id: "chocodoim", nome: "Chocodoim", grupo: "Chocolate", camadas: ["chocolate-ao-leite", "amendoim"], descricao: "Chocolate Ao Leite Com Amendoim" },
  { id: "white-morango", nome: "White morango", grupo: "Morango", camadas: ["chocolate-branco", "morango"], descricao: "Chocolate branco com fatias de morango" },
  { id: "morango-com-chocolate-ao-leite", nome: "Morango com chocolate ao leite", grupo: "Morango", camadas: ["chocolate-ao-leite", "morango"], descricao: "Chocolate ao leite e fatias morango" },
  { id: "tentacao", nome: "Tentação", grupo: "Morango", camadas: ["chocolate-ao-leite", "morango", "amendoim"], descricao: "Chocolate ao leite, fatias de morango e amendoim." },
  { id: "oreo-white", nome: "Oreo white", grupo: "Chocolate", camadas: ["chocolate-branco", "oreo"], descricao: "Chocolate branco com biscoito Oreo" },
  { id: "oreo-black", nome: "Oreo black", grupo: "Chocolate", camadas: ["chocolate-ao-leite", "oreo"], descricao: "Chocolate ao leite com biscoito Oreo" },
  { id: "ovomaltine-black", nome: "Ovomaltine black", grupo: "Chocolate", camadas: ["chocolate-ao-leite", "ovomaltine"], descricao: "Chocolate preto com Ovomaltine" },
  { id: "ovomaltine-white", nome: "Ovomaltine white", grupo: "Chocolate", camadas: ["chocolate-branco", "ovomaltine"], descricao: "Chocolate branco com Ovomaltine." },
  { id: "pacoca", nome: "Paçoca", grupo: "Doce de leite e goiabada", camadas: ["doce-de-leite", "pacoca"], descricao: "Doce de leite itambé com paçoca" },
  { id: "romeu-e-julieta", nome: "Romeu e Julieta", grupo: "Doce de leite e goiabada", camadas: ["catupiry", "goiabada"], descricao: "Catupiry com goiabada predileta" },
  { id: "mucarela-com-goiabada", nome: "Muçarela com goiabada", grupo: "Doce de leite e goiabada", camadas: ["mucarela", "goiabada"], descricao: "Queijo muçarela e goiabada" },
  { id: "black-white", nome: "Black white", grupo: "Chocolate", camadas: ["chocolate-ao-leite", "chocolate-branco"], descricao: "Chocolate ao leite e branco" },
  { id: "chocolate", nome: "Chocolate", grupo: "Chocolate", camadas: ["chocolate-ao-leite"], descricao: "Chocolate ao leite" },
  { id: "chocolate-branco", nome: "Chocolate branco", grupo: "Chocolate", camadas: ["chocolate-branco"], descricao: "Chocolate branco" },
  { id: "beijinho", nome: "Beijinho", grupo: "Chocolate", camadas: ["chocolate-branco", "coco"], descricao: "Chocolate branco e coco flocado" },
  { id: "prestigio", nome: "Prestígio", grupo: "Chocolate", camadas: ["chocolate-ao-leite", "coco"], descricao: "Chocolate preto com coco flocado" },
  { id: "doce-de-leite-com-coco", nome: "Doce de leite com coco", grupo: "Doce de leite e goiabada", camadas: ["doce-de-leite", "coco"], descricao: "" },
  { id: "confete-white", nome: "Confete white", grupo: "Chocolate", camadas: ["chocolate-branco", "confete"], descricao: "Chocolate branco com Confete" },
  { id: "confete", nome: "Confete", grupo: "Chocolate", camadas: ["chocolate-ao-leite", "confete"], descricao: "Chocolate ao leite com Confete" },
];

export const sabores = [...salgadas, ...doces];
export const saborDe = (id: string) => sabores.find((s) => s.id === id)!;
