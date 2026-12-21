/**
 * Monitor IA: base simulada de acontecimentos de mercado e hipóteses avaliadas.
 *
 * Todas as empresas, fundos e notícias são fictícios: nenhum acontecimento é atribuído a empresas
 * ou veículos reais. Índices, câmbio e juros aparecem apenas como fatores de mercado genéricos.
 * Os dados são locais e determinísticos (nenhuma chamada a serviços de IA ou de notícias).
 */
import { createRandom } from './random';

export type Classification = 'excessiva' | 'insuficiente' | 'compativel';
export const CLASSIFICATIONS: readonly { id: Classification; label: string }[] = [
  { id: 'excessiva', label: 'Possível reação excessiva' },
  { id: 'insuficiente', label: 'Possível reação insuficiente' },
  { id: 'compativel', label: 'Reação compatível' },
];
export const classificationLabel = (id: Classification) => CLASSIFICATIONS.find((c) => c.id === id)!.label;

export type MarketId = 'b3' | 'us' | 'crypto' | 'tesouro';
export const MARKETS: readonly { id: MarketId; label: string }[] = [
  { id: 'b3', label: 'B3' },
  { id: 'us', label: 'EUA' },
  { id: 'crypto', label: 'Bitcoin' },
  { id: 'tesouro', label: 'Tesouro Direto' },
];
export const ASSET_TYPES = ['Ações', 'ETFs', 'Criptoativos', 'Títulos públicos'] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

export type Evidence = 1 | 2 | 3;
export const EVIDENCE_LABEL: Record<Evidence, string> = { 1: 'Fraca', 2: 'Moderada', 3: 'Consistente' };

export type SeriesRole = 'asset' | 'control' | 'peer';
export type CaseSeries = { id: string; name: string; role: SeriesRole; values: number[] };

export type MonitorCase = {
  id: string;
  /** Data do relatório (pregão de referência). */
  date: string;
  /** Horário da divulgação. */
  time: string;
  afterHours: boolean;
  market: MarketId;
  type: AssetType;
  asset: string;
  assetNote: string;
  topic: string;
  headline: string;
  event: string;
  hypothesis: string;
  /** Variação observada desde a divulgação (fração). */
  change: number;
  /** Faixa estimada pela hipótese para a reação (fração). */
  expected: [number, number];
  changeLabel?: string;
  classification: Classification;
  evidence: Evidence;
  factors: { name: string; change: string; note: string }[];
  facts: string[];
  hypotheses: string[];
  interpretations: string[];
  attention: string[];
  conclusion: string;
  /** Rótulos dos pontos da série (pregão e horário). */
  labels: string[];
  /** Índice da divulgação na série. */
  newsIndex: number;
  series: CaseSeries[];
};

export type ReportDay = {
  date: string;
  news: number;
  summary: string;
  events: { time: string; text: string }[];
  discarded: { reason: string; count: number; example: string }[];
};

export const REPORT_DAYS: readonly ReportDay[] = [
  {
    date: '2026-12-16',
    news: 402,
    summary:
      'Pregão marcado pela abertura dos juros longos nos Estados Unidos após dados de emprego acima do esperado. Duas hipóteses sobreviveram à avaliação: uma possível reação excessiva em um ETF americano de tecnologia de alto crescimento e uma reação compatível com os fundamentos em um ETF brasileiro de empresas de menor capitalização.',
    events: [
      { time: '10:30', text: 'Dados de emprego nos EUA superam as projeções; juros de 10 anos sobem 0,14 p.p.' },
      { time: '11:15', text: 'Curva de juros brasileira acompanha o movimento externo nos vencimentos longos.' },
      { time: '14:00', text: 'Moedas emergentes perdem valor frente ao dólar; real recua 0,8%.' },
      { time: '16:40', text: 'Bolsas americanas fecham em queda, lideradas por empresas de tecnologia.' },
    ],
    discarded: [
      { reason: 'Reação explicada por fatores de mercado', count: 5, example: 'Queda de bancos médios atribuída a notícia setorial foi integralmente explicada pela abertura da curva de juros.' },
      { reason: 'Informação já refletida antes da divulgação', count: 3, example: 'Revisão de rating de uma distribuidora fictícia já era esperada e o preço não reagiu além do índice.' },
      { reason: 'Liquidez insuficiente para avaliar', count: 3, example: 'Ação de baixa liquidez com variação de 6% em apenas 14 negócios.' },
      { reason: 'Evento sem impacto econômico mensurável', count: 2, example: 'Troca de diretor sem alteração de guidance ou estratégia anunciada.' },
    ],
  },
  {
    date: '2026-12-17',
    news: 431,
    summary:
      'Dia concentrado em notícias corporativas e de commodities. Foram identificados três casos: resultado trimestral de uma varejista fictícia com reação compatível, uma paralisação industrial cuja reação parece insuficiente diante do impacto estimado e uma alta do petróleo não acompanhada integralmente por uma produtora fictícia.',
    events: [
      { time: '07:45', text: 'Varejista Horizonte Casa (fictícia) divulga resultado do terceiro trimestre antes da abertura.' },
      { time: '09:10', text: 'Grupo de países exportadores anuncia corte adicional de produção; petróleo sobe 6,8%.' },
      { time: '19:20', text: 'Aurora Siderurgia (fictícia) comunica parada programada de alto-forno por 30 dias, após o fechamento.' },
      { time: '15:30', text: 'Dólar sobe 0,4% e índice de ações local fecha estável.' },
    ],
    discarded: [
      { reason: 'Reação explicada por fatores de mercado', count: 4, example: 'Alta de exportadoras foi explicada pela variação do dólar no dia.' },
      { reason: 'Informação não confirmada por segunda fonte', count: 4, example: 'Rumor de aquisição em rede social sem comunicado ou fato relevante.' },
      { reason: 'Liquidez insuficiente para avaliar', count: 3, example: 'Cota de fundo imobiliário com volume 90% abaixo da média de 20 pregões.' },
      { reason: 'Evento sem impacto econômico mensurável', count: 3, example: 'Mudança de sede administrativa sem efeito em receitas ou custos.' },
    ],
  },
  {
    date: '2026-12-18',
    news: 451,
    summary:
      'Inflação de curto prazo acima das projeções pressionou os juros reais, e um anúncio de alocação institucional movimentou o bitcoin. Três casos seguem em acompanhamento: títulos atrelados à inflação com possível reação excessiva, bitcoin com alta acima do que o fluxo anunciado justificaria e um ETF americano de semicondutores com reação compatível.',
    events: [
      { time: '09:00', text: 'Indicador de inflação de curto prazo vem 0,21 p.p. acima da mediana das projeções.' },
      { time: '09:40', text: 'Taxas dos títulos atrelados à inflação sobem até 0,18 p.p. nos vencimentos longos.' },
      { time: '12:05', text: 'Fundo de pensão estrangeiro (fictício) anuncia alocação de 0,5% do patrimônio em bitcoin.' },
      { time: '14:30', text: 'Nova regra de exportação de chips avançados é publicada nos EUA.' },
    ],
    discarded: [
      { reason: 'Reação explicada por fatores de mercado', count: 5, example: 'Queda de construtoras explicada pelo movimento dos juros após o dado de inflação.' },
      { reason: 'Informação já refletida antes da divulgação', count: 4, example: 'Aumento de dividendos já antecipado em teleconferência anterior.' },
      { reason: 'Informação não confirmada por segunda fonte', count: 3, example: 'Suposta encomenda bilionária citada em fórum, sem confirmação da empresa.' },
      { reason: 'Evento sem impacto econômico mensurável', count: 2, example: 'Prêmio de reconhecimento de marca sem efeito financeiro estimável.' },
    ],
  },
];

/* ------------------------------------------------------------------------------------------------
   Séries normalizadas (base 100) em barras de 30 minutos: pregão anterior + pregão do evento
   ---------------------------------------------------------------------------------------------- */

const SLOTS = ['10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'];

function previousBusinessDay(iso: string) {
  const d = new Date(iso + 'T00:00:00Z');
  do d.setUTCDate(d.getUTCDate() - 1);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6);
  return d.toISOString().slice(0, 10);
}
const short = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Rótulos de dois pregões; para criptoativos, 32 períodos contínuos de 1h30. */
function labelsFor(date: string) {
  const prev = previousBusinessDay(date);
  return [...SLOTS.map((s) => `${short(prev)} ${s}`), ...SLOTS.map((s) => `${short(date)} ${s}`)];
}

/**
 * Trajetória: ruído antes da notícia, salto parcial no primeiro intervalo e convergência gradual
 * para a variação final. `pre` é a variação acumulada antes da divulgação.
 */
function path(seed: number, newsIndex: number, change: number, noise: number, pre = 0) {
  const rng = createRandom(seed);
  const n = SLOTS.length * 2;
  const values: number[] = [];
  let level = 100;
  for (let i = 0; i < n; i++) {
    if (i === 0) {
      values.push(100);
      continue;
    }
    if (i < newsIndex) level = 100 * (1 + (pre * i) / newsIndex) + noise * 100 * rng.normal() * 0.5;
    else {
      const k = i - newsIndex;
      const reached = 1 - Math.exp(-(k + 1) / 2.2);
      const base = values[newsIndex - 1] ?? 100;
      level = base * (1 + change * reached) + noise * 100 * rng.normal() * 0.6;
    }
    values.push(level);
  }
  // A última barra fecha exatamente na variação informada em relação à barra anterior à notícia.
  const ref = values[newsIndex - 1];
  values[n - 1] = ref * (1 + change);
  return values.map((v) => Math.round(v * 100) / 100);
}

type CaseSeed = Omit<MonitorCase, 'labels' | 'newsIndex' | 'series'> & {
  newsSlot: number;
  lines: { id: string; name: string; role: SeriesRole; change: number; noise: number; pre?: number }[];
};

const SEEDS: readonly CaseSeed[] = [
  {
    id: 'mon-01',
    date: '2026-12-16',
    time: '10:30',
    afterHours: false,
    market: 'us',
    type: 'ETFs',
    asset: 'ETF de tecnologia de alto crescimento',
    assetNote: 'Fundo de índice fictício negociado nos EUA',
    topic: 'Juros internacionais',
    headline: 'Juros longos dos EUA sobem após dados de emprego acima do esperado',
    event:
      'Os dados de emprego nos EUA superaram as projeções e a taxa do título de 10 anos subiu 0,14 p.p. no dia. Ativos de duration longa, cujo valor depende de lucros distantes, tendem a ser os mais sensíveis.',
    hypothesis:
      'Com sensibilidade histórica de cerca de −18% a −24% por ponto percentual de juros longos, uma alta de 0,14 p.p. justificaria queda entre 2,5% e 3,4%. Uma queda bem maior pode indicar reação excessiva.',
    change: -0.061,
    expected: [-0.034, -0.025],
    classification: 'excessiva',
    evidence: 2,
    factors: [
      { name: 'Juros de 10 anos (EUA)', change: '+0,14 p.p.', note: 'Principal fator do dia' },
      { name: 'Índice amplo de ações dos EUA', change: '−1,1%', note: 'Grupo de controle' },
      { name: 'Dólar frente ao real', change: '+0,8%', note: 'Afeta o investidor brasileiro' },
      { name: 'Petróleo', change: '−0,4%', note: 'Sem relação direta' },
    ],
    facts: [
      'Os dados de emprego vieram acima da mediana das projeções.',
      'A taxa de 10 anos dos EUA subiu 0,14 p.p. no pregão.',
      'O ETF caiu 6,1% desde a divulgação, contra −1,1% do índice amplo.',
    ],
    hypotheses: [
      'A queda excede a faixa de 2,5% a 3,4% sugerida pela sensibilidade histórica aos juros.',
      'Parte do movimento pode refletir redução de posições alavancadas, não uma mudança de fundamentos.',
    ],
    interpretations: [
      'O mercado pode estar extrapolando um único dado de emprego para a trajetória de juros dos próximos trimestres.',
      'Se os juros se estabilizarem, a diferença em relação à faixa estimada tende a ser revista.',
    ],
    attention: [
      'A sensibilidade a juros muda ao longo do tempo e foi estimada com dados de 3 anos.',
      'Resultados trimestrais de empresas do índice saem em duas semanas e podem justificar o movimento.',
      'Hipótese alternativa: rotação setorial já em curso antes da divulgação.',
    ],
    conclusion:
      'A reação parece superior à justificada pelo movimento de juros. O caso merece acompanhamento e análise complementar do profissional; não há indicação de ordem.',
    newsSlot: 17,
    lines: [
      { id: 'asset', name: 'ETF de tecnologia de alto crescimento', role: 'asset', change: -0.061, noise: 0.0016 },
      { id: 'control', name: 'Índice amplo de ações dos EUA', role: 'control', change: -0.011, noise: 0.0008 },
      { id: 'peer', name: 'ETF de tecnologia consolidada', role: 'peer', change: -0.029, noise: 0.0011 },
    ],
  },
  {
    id: 'mon-02',
    date: '2026-12-16',
    time: '11:15',
    afterHours: false,
    market: 'b3',
    type: 'ETFs',
    asset: 'ETF de small caps brasileiras',
    assetNote: 'Fundo de índice fictício negociado na B3',
    topic: 'Curva de juros local',
    headline: 'Curva de juros local acompanha alta externa e pressiona empresas menores',
    event:
      'A curva de juros brasileira subiu nos vencimentos longos acompanhando o movimento externo. Empresas de menor capitalização são mais dependentes de crédito e mais sensíveis a juros.',
    hypothesis:
      'Com alta de 0,12 p.p. no juro futuro longo e sensibilidade histórica de −14% a −20% por ponto, a queda esperada ficaria entre 1,7% e 2,4%.',
    change: -0.021,
    expected: [-0.024, -0.017],
    classification: 'compativel',
    evidence: 3,
    factors: [
      { name: 'Juro futuro longo (Brasil)', change: '+0,12 p.p.', note: 'Principal fator do dia' },
      { name: 'Índice de ações local', change: '−0,6%', note: 'Grupo de controle' },
      { name: 'Dólar frente ao real', change: '+0,8%', note: 'Pressão adicional' },
      { name: 'Juros de 10 anos (EUA)', change: '+0,14 p.p.', note: 'Origem do movimento' },
    ],
    facts: [
      'O juro futuro longo subiu 0,12 p.p.',
      'O ETF recuou 2,1%; o índice amplo, 0,6%.',
      'O volume negociado ficou 30% acima da média de 20 pregões.',
    ],
    hypotheses: ['A queda está dentro da faixa estimada pela sensibilidade histórica aos juros.'],
    interpretations: ['O movimento parece refletir a mudança no custo de capital, sem sinais de exagero.'],
    attention: [
      'A composição do ETF muda trimestralmente e altera a sensibilidade a juros.',
      'Dados de atividade local na próxima semana podem mudar a leitura.',
    ],
    conclusion:
      'Reação compatível com a variação dos juros. A hipótese de distorção foi enfraquecida; o caso permanece apenas como registro.',
    newsSlot: 18,
    lines: [
      { id: 'asset', name: 'ETF de small caps brasileiras', role: 'asset', change: -0.021, noise: 0.0012 },
      { id: 'control', name: 'Índice de ações local', role: 'control', change: -0.006, noise: 0.0008 },
      { id: 'peer', name: 'ETF de dividendos brasileiros', role: 'peer', change: -0.009, noise: 0.0008 },
    ],
  },
  {
    id: 'mon-03',
    date: '2026-12-17',
    time: '07:45',
    afterHours: true,
    market: 'b3',
    type: 'Ações',
    asset: 'Horizonte Casa ON',
    assetNote: 'Varejista fictícia listada na B3',
    topic: 'Resultado corporativo',
    headline: 'Horizonte Casa (fictícia) tem lucro 18% acima do consenso, mas margem bruta recua',
    event:
      'A varejista divulgou antes da abertura lucro 18% acima das projeções, impulsionado por receita financeira não recorrente. A margem bruta recuou 0,9 p.p. por promoções.',
    hypothesis:
      'Excluindo o efeito não recorrente, o lucro operacional ficou 4% acima do esperado. Uma alta entre 2% e 4,5% seria coerente com a surpresa operacional.',
    change: 0.034,
    expected: [0.02, 0.045],
    classification: 'compativel',
    evidence: 2,
    factors: [
      { name: 'Índice de ações local', change: '+0,1%', note: 'Grupo de controle' },
      { name: 'Índice de varejo (setorial)', change: '+0,6%', note: 'Concorrentes' },
      { name: 'Juro futuro curto', change: '−0,03 p.p.', note: 'Efeito pequeno' },
      { name: 'Dólar frente ao real', change: '+0,4%', note: 'Pouco relevante para o setor' },
    ],
    facts: [
      'Lucro líquido 18% acima do consenso; lucro operacional 4% acima.',
      'Margem bruta recuou 0,9 p.p.',
      'A ação subiu 3,4% desde a abertura; concorrentes, 0,6%.',
    ],
    hypotheses: ['O mercado parece ter separado o efeito não recorrente da surpresa operacional.'],
    interpretations: ['A variação está dentro da faixa coerente com a surpresa operacional.'],
    attention: [
      'Divulgação antes da abertura: parte da reação ocorreu no leilão de abertura.',
      'A teleconferência com analistas ocorre à tarde e pode trazer novas informações.',
    ],
    conclusion: 'Reação compatível com o resultado operacional. Não há indício de distorção relevante.',
    newsSlot: 16,
    lines: [
      { id: 'asset', name: 'Horizonte Casa ON', role: 'asset', change: 0.034, noise: 0.0014 },
      { id: 'control', name: 'Índice de ações local', role: 'control', change: 0.001, noise: 0.0007 },
      { id: 'peer', name: 'Índice de varejo (setorial)', role: 'peer', change: 0.006, noise: 0.0009 },
    ],
  },
  {
    id: 'mon-04',
    date: '2026-12-17',
    time: '09:10',
    afterHours: false,
    market: 'b3',
    type: 'Ações',
    asset: 'Atlântica Petróleo PN',
    assetNote: 'Produtora fictícia listada na B3',
    topic: 'Petróleo',
    headline: 'Petróleo sobe 6,8% após corte de produção; produtora fictícia avança apenas 1,9%',
    event:
      'Um grupo de países exportadores anunciou corte adicional de produção. O petróleo tipo Brent subiu 6,8% no dia e as produtoras globais avançaram em média 4,6%.',
    hypothesis:
      'Com sensibilidade histórica de 0,55 a 0,75 ao preço do petróleo, a alta esperada para a produtora ficaria entre 3,7% e 5,1%. Uma alta de 1,9% pode indicar reação insuficiente.',
    change: 0.019,
    expected: [0.037, 0.051],
    classification: 'insuficiente',
    evidence: 2,
    factors: [
      { name: 'Petróleo tipo Brent', change: '+6,8%', note: 'Principal fator do dia' },
      { name: 'Produtoras globais (média)', change: '+4,6%', note: 'Concorrentes' },
      { name: 'Índice de ações local', change: '0,0%', note: 'Grupo de controle' },
      { name: 'Dólar frente ao real', change: '+0,4%', note: 'Favorece receitas em dólar' },
    ],
    facts: [
      'O Brent subiu 6,8% e as produtoras globais, 4,6% em média.',
      'A Atlântica Petróleo (fictícia) subiu 1,9% no mesmo intervalo.',
      'Não houve comunicado da empresa no dia.',
    ],
    hypotheses: [
      'A diferença em relação à faixa estimada (3,7% a 5,1%) sugere que o preço ainda não incorporou a alta do petróleo.',
      'Alternativa: o mercado pode atribuir maior risco de interferência na política de preços da empresa.',
    ],
    interpretations: ['Se a alta do petróleo se sustentar, a diferença em relação às concorrentes tende a diminuir.'],
    attention: [
      'Contratos de hedge podem reduzir a sensibilidade da empresa ao preço do petróleo no curto prazo.',
      'Alta do petróleo em um único dia pode ser revertida em sessões seguintes.',
      'Hipótese alternativa: risco regulatório específico da empresa.',
    ],
    conclusion:
      'Possível reação insuficiente frente ao movimento do petróleo e das concorrentes. A conclusão depende da persistência do preço e deve ser avaliada pelo profissional; não há indicação de ordem.',
    newsSlot: 16,
    lines: [
      { id: 'asset', name: 'Atlântica Petróleo PN', role: 'asset', change: 0.019, noise: 0.0012 },
      { id: 'control', name: 'Índice de ações local', role: 'control', change: 0, noise: 0.0007 },
      { id: 'peer', name: 'Produtoras globais (média)', role: 'peer', change: 0.046, noise: 0.001 },
    ],
  },
  {
    id: 'mon-05',
    date: '2026-12-17',
    time: '19:20',
    afterHours: true,
    market: 'b3',
    type: 'Ações',
    asset: 'Aurora Siderurgia ON',
    assetNote: 'Siderúrgica fictícia listada na B3',
    topic: 'Paralisação industrial',
    headline: 'Aurora Siderurgia (fictícia) anuncia parada de alto-forno por 30 dias',
    event:
      'Após o fechamento, a empresa comunicou a parada de um alto-forno responsável por cerca de 22% da produção, por 30 dias, para manutenção corretiva não prevista.',
    hypothesis:
      'A parada reduz o resultado operacional do trimestre em cerca de 6%. Considerando o peso do trimestre no valor da empresa, uma queda entre 2,8% e 4,2% seria coerente; a reação observada foi menor.',
    change: -0.009,
    expected: [-0.042, -0.028],
    classification: 'insuficiente',
    evidence: 1,
    factors: [
      { name: 'Minério de ferro', change: '+0,9%', note: 'Aumenta custo e preço do aço' },
      { name: 'Índice de ações local', change: '+0,3%', note: 'Grupo de controle' },
      { name: 'Metalúrgica Serra Alta (fictícia)', change: '+1,2%', note: 'Concorrente beneficiada' },
      { name: 'Dólar frente ao real', change: '−0,2%', note: 'Pouco relevante' },
    ],
    facts: [
      'Divulgação às 19:20, após o fechamento do pregão.',
      'Na abertura seguinte, a ação caiu 0,9%; a concorrente subiu 1,2%.',
      'A empresa não divulgou estimativa de impacto financeiro.',
    ],
    hypotheses: [
      'O impacto estimado de 6% no resultado do trimestre sugere queda maior do que a observada.',
      'Alternativa: o mercado pode esperar repasse de preços que compense parte da perda.',
    ],
    interpretations: ['A ausência de estimativa oficial de impacto pode estar atrasando a precificação.'],
    attention: [
      'Divulgação fora do horário de negociação: a reação ficou concentrada no leilão de abertura.',
      'Dados faltantes: a empresa não informou o custo da manutenção.',
      'Evidência fraca: estimativa de impacto baseada em capacidade nominal, não em produção efetiva.',
    ],
    conclusion:
      'Possível reação insuficiente, com evidência fraca. É recomendável aguardar a estimativa oficial de impacto antes de qualquer conclusão; o monitor não indica ordens.',
    newsSlot: 16,
    lines: [
      { id: 'asset', name: 'Aurora Siderurgia ON', role: 'asset', change: -0.009, noise: 0.0012 },
      { id: 'control', name: 'Índice de ações local', role: 'control', change: 0.003, noise: 0.0007 },
      { id: 'peer', name: 'Metalúrgica Serra Alta ON', role: 'peer', change: 0.012, noise: 0.001 },
    ],
  },
  {
    id: 'mon-06',
    date: '2026-12-18',
    time: '09:00',
    afterHours: false,
    market: 'tesouro',
    type: 'Títulos públicos',
    asset: 'Título atrelado ao IPCA com vencimento em 2035',
    assetNote: 'Cenário avaliado apenas para compra (Tesouro Direto)',
    topic: 'Expectativa de inflação',
    headline: 'Inflação de curto prazo surpreende e juros reais longos sobem 0,18 p.p.',
    event:
      'O indicador de inflação de curto prazo veio 0,21 p.p. acima da mediana das projeções. A taxa real do título com vencimento em 2035 subiu 0,18 p.p., e o preço recuou 1,6%.',
    hypothesis:
      'Uma surpresa de inflação corrente deveria afetar mais a inflação implícita do que o juro real de longo prazo. Uma alta de 0,05 a 0,09 p.p. na taxa real seria coerente; a alta observada pode indicar reação excessiva.',
    change: -0.016,
    expected: [-0.008, -0.004],
    changeLabel: 'Preço −1,6% · taxa real +0,18 p.p.',
    classification: 'excessiva',
    evidence: 2,
    factors: [
      { name: 'Juro futuro longo (nominal)', change: '+0,22 p.p.', note: 'Acompanha a surpresa' },
      { name: 'Inflação implícita longa', change: '+0,04 p.p.', note: 'Variou pouco' },
      { name: 'Dólar frente ao real', change: '+0,3%', note: 'Efeito secundário' },
      { name: 'Juros de 10 anos (EUA)', change: '+0,02 p.p.', note: 'Estável' },
    ],
    facts: [
      'O indicador de inflação veio 0,21 p.p. acima da mediana das projeções.',
      'A taxa real do vencimento 2035 subiu 0,18 p.p.; a inflação implícita, 0,04 p.p.',
      'O preço unitário do título recuou 1,6%.',
    ],
    hypotheses: [
      'A alta do juro real excede a faixa coerente com uma surpresa de inflação de curto prazo.',
      'Do ponto de vista de quem compra, a taxa real mais alta pode representar um ponto de entrada mais favorável.',
    ],
    interpretations: [
      'O movimento pode refletir prêmio de risco fiscal ou de liquidez, não apenas a inflação.',
    ],
    attention: [
      'Cenário avaliado apenas sob a ótica de compra: títulos públicos não são analisados para venda neste monitor.',
      'Marcação a mercado: o preço pode oscilar até o vencimento.',
      'Hipótese alternativa: aumento do prêmio de risco fiscal, não captado pelo modelo.',
    ],
    conclusion:
      'Possível reação excessiva da taxa real. O cenário de compra pode ser avaliado pelo profissional à luz do perfil e do horizonte de cada cliente; o monitor não executa nem recomenda ordens.',
    newsSlot: 16,
    lines: [
      { id: 'asset', name: 'Título IPCA+ 2035 (preço)', role: 'asset', change: -0.016, noise: 0.0004 },
      { id: 'control', name: 'Título prefixado longo (preço)', role: 'control', change: -0.011, noise: 0.0004 },
      { id: 'peer', name: 'Título IPCA+ 2029 (preço)', role: 'peer', change: -0.005, noise: 0.0003 },
    ],
  },
  {
    id: 'mon-07',
    date: '2026-12-18',
    time: '12:05',
    afterHours: false,
    market: 'crypto',
    type: 'Criptoativos',
    asset: 'Bitcoin',
    assetNote: 'Cotação em reais',
    topic: 'Criptoativos',
    headline: 'Fundo de pensão estrangeiro (fictício) anuncia alocação em bitcoin',
    event:
      'Um fundo de pensão estrangeiro fictício anunciou a alocação de 0,5% do patrimônio em bitcoin ao longo de seis meses. O bitcoin subiu 9,8% em 24 horas, com volume 2,4 vezes a média.',
    hypothesis:
      'O fluxo anunciado, diluído em seis meses, representa menos de 0,3% do volume diário. Uma alta de 2% a 4% seria coerente com o efeito de sinalização; 9,8% pode indicar reação excessiva.',
    change: 0.098,
    expected: [0.02, 0.04],
    classification: 'excessiva',
    evidence: 2,
    factors: [
      { name: 'Ethereum', change: '+6,1%', note: 'Grupo comparável' },
      { name: 'Índice amplo de ações dos EUA', change: '+0,3%', note: 'Grupo de controle' },
      { name: 'Dólar frente ao real', change: '+0,3%', note: 'Afeta a cotação em reais' },
      { name: 'Juros de 10 anos (EUA)', change: '+0,02 p.p.', note: 'Estável' },
    ],
    facts: [
      'Anúncio às 12:05 de alocação gradual em seis meses.',
      'O bitcoin subiu 9,8% em 24 horas; o volume foi 2,4 vezes a média.',
      'Posições alavancadas vendidas foram liquidadas na primeira hora.',
    ],
    hypotheses: [
      'A alta supera o impacto do fluxo anunciado; parte do movimento pode vir de liquidação de posições vendidas.',
    ],
    interpretations: ['Movimentos movidos por liquidação forçada costumam ser parcialmente revertidos.'],
    attention: [
      'Mercado de negociação contínua (24 horas): a janela de comparação não tem fechamento.',
      'Alta volatilidade histórica: movimentos de 10% não são raros nesse ativo.',
      'Hipótese alternativa: o anúncio pode antecipar movimentos de outros investidores institucionais.',
    ],
    conclusion:
      'Possível reação excessiva, com evidência moderada. O caso segue em acompanhamento para análise do profissional; não há indicação de ordem.',
    newsSlot: 15,
    lines: [
      { id: 'asset', name: 'Bitcoin (R$)', role: 'asset', change: 0.098, noise: 0.003 },
      { id: 'control', name: 'Índice amplo de ações dos EUA', role: 'control', change: 0.003, noise: 0.0008 },
      { id: 'peer', name: 'Ethereum (R$)', role: 'peer', change: 0.061, noise: 0.0028 },
    ],
  },
  {
    id: 'mon-08',
    date: '2026-12-18',
    time: '14:30',
    afterHours: false,
    market: 'us',
    type: 'Ações',
    asset: 'Nórdica Semicondutores',
    assetNote: 'Fabricante fictícia de chips listada nos EUA',
    topic: 'Restrição comercial',
    headline: 'Nova regra de exportação de chips pressiona fabricante fictícia',
    event:
      'Foi publicada nos EUA uma regra que restringe a exportação de chips avançados. A Nórdica Semicondutores (fictícia) tem cerca de 14% da receita nos mercados afetados.',
    hypothesis:
      'Com 14% da receita exposta e possibilidade de redirecionamento parcial, uma queda entre 3% e 5% seria coerente.',
    change: -0.041,
    expected: [-0.05, -0.03],
    classification: 'compativel',
    evidence: 3,
    factors: [
      { name: 'Índice de semicondutores', change: '−2,2%', note: 'Concorrentes' },
      { name: 'Índice amplo de ações dos EUA', change: '−0,3%', note: 'Grupo de controle' },
      { name: 'Juros de 10 anos (EUA)', change: '+0,02 p.p.', note: 'Estável' },
      { name: 'Dólar frente ao real', change: '+0,3%', note: 'Afeta o investidor brasileiro' },
    ],
    facts: [
      'Cerca de 14% da receita está nos mercados afetados pela regra.',
      'A ação caiu 4,1%; o índice setorial, 2,2%.',
    ],
    hypotheses: ['A queda está dentro da faixa estimada pela exposição de receita.'],
    interpretations: ['A diferença para o setor é explicada pela maior exposição da empresa.'],
    attention: [
      'Detalhes de licenças de exportação ainda não foram publicados.',
      'A empresa pode divulgar estimativa própria de impacto nos próximos dias.',
    ],
    conclusion: 'Reação compatível com a exposição estimada. A hipótese de distorção foi enfraquecida.',
    newsSlot: 25,
    lines: [
      { id: 'asset', name: 'Nórdica Semicondutores', role: 'asset', change: -0.041, noise: 0.0014 },
      { id: 'control', name: 'Índice amplo de ações dos EUA', role: 'control', change: -0.003, noise: 0.0007 },
      { id: 'peer', name: 'Índice de semicondutores', role: 'peer', change: -0.022, noise: 0.0011 },
    ],
  },
];

export const CASES: readonly MonitorCase[] = SEEDS.map((seed, k) => {
  const { newsSlot, lines, ...rest } = seed;
  return {
    ...rest,
    labels: labelsFor(seed.date),
    newsIndex: newsSlot,
    series: lines.map((l, j) => ({
      id: l.id,
      name: l.name,
      role: l.role,
      values: path(7_100 + k * 97 + j * 13, newsSlot, l.change, l.noise, l.pre ?? 0),
    })),
  };
});

export const caseById = (id: string) => CASES.find((c) => c.id === id);

/** Indicadores da base de relatórios (todas as datas ou uma data específica). */
export function monitorStats(date: string | 'all') {
  const days = REPORT_DAYS.filter((d) => date === 'all' || d.date === date);
  const cases = CASES.filter((c) => date === 'all' || c.date === date);
  const discarded = days.reduce((s, d) => s + d.discarded.reduce((t, x) => t + x.count, 0), 0);
  return {
    news: days.reduce((s, d) => s + d.news, 0),
    hypotheses: cases.length + discarded,
    cases: cases.length,
    distortions: cases.filter((c) => c.classification !== 'compativel').length,
    discarded,
  };
}

/** Variação de uma série desde a barra anterior à divulgação. */
export const seriesChange = (c: MonitorCase, s: CaseSeries) =>
  s.values[s.values.length - 1] / s.values[c.newsIndex - 1] - 1;
