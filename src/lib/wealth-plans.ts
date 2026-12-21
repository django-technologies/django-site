// Django Wealth: planos, preços e funcionalidades.
// Cobrança por cliente ativo por mês, sem mensalidade mínima, taxa fixa ou franquia.
// Fonte única para os cards, a tabela comparativa, as perguntas frequentes e o
// contexto comercial enviado com a solicitação de demonstração. Valores
// PROVISÓRIOS, usados apenas no protótipo: alterar aqui atualiza o site inteiro.
// Funções puras (sem I/O), compartilhadas entre cliente e servidor.

export const PRICING = {
  /** Exibe o aviso "Valores ilustrativos" enquanto a precificação não for definitiva. */
  illustrative: true,
  illustrativeLabel: 'Valores ilustrativos',
  currency: 'BRL',
  locale: 'pt-BR',
  /** Simulador: valor inicial, mínimo, fim do slider e marcações de referência. */
  initialClients: 50,
  minClients: 1,
  sliderMax: 500,
  marks: [10, 25, 50, 100, 200, 500],
  /** Limite do campo numérico (acima do slider), para evitar valores absurdos. */
  maxClients: 100_000,
} as const;

export type PlanId = 'essential' | 'professional' | 'intelligence';

export type Plan = {
  id: PlanId;
  name: string;
  /** Preço por cliente ativo, em reais por mês. Única componente da cobrança. */
  pricePerClient: number;
  description: string;
  /** Destaque comercial (selo). */
  badge?: string;
  cta: string;
  /** Resumo do card: cada item aponta as funcionalidades da tabela que representa. */
  highlights: { label: string; covers: FeatureId[] }[];
  /** "Tudo do Essential.": inclui o plano anterior. */
  includesPrevious: boolean;
};

export type FeatureId = (typeof CATEGORIES)[number]['features'][number]['id'];

export const CATEGORIES = [
  {
    id: 'consolidacao',
    title: 'Consolidação patrimonial',
    from: 'essential',
    features: [
      { id: 'visao-geral', label: 'Visão geral do escritório' },
      { id: 'b3', label: 'Integração com a B3' },
      { id: 'open-finance', label: 'Integração com Open Finance' },
      { id: 'multi-instituicoes', label: 'Consolidação de múltiplas instituições' },
      { id: 'reconciliacao', label: 'Reconciliação de posições' },
      { id: 'ativos-externos', label: 'Cadastro de ativos externos' },
      { id: 'por-instituicao', label: 'Distribuição por instituição' },
      { id: 'por-classe', label: 'Distribuição por classe de ativo' },
      { id: 'evolucao', label: 'Evolução patrimonial' },
      { id: 'rentabilidade', label: 'Rentabilidade acumulada' },
      { id: 'benchmarks', label: 'Comparação com benchmarks' },
    ],
  },
  {
    id: 'analises',
    title: 'Análises avançadas',
    from: 'professional',
    features: [
      { id: 'volatilidade', label: 'Volatilidade anualizada' },
      { id: 'sharpe', label: 'Índice de Sharpe' },
      { id: 'drawdown', label: 'Drawdown máximo' },
      { id: 'beta', label: 'Beta' },
      { id: 'correlacao', label: 'Matriz de correlação' },
      { id: 'concentracao', label: 'Análise de concentração' },
      { id: 'alocacao', label: 'Alocação de referência' },
      { id: 'atribuicao', label: 'Atribuição de performance' },
    ],
  },
  {
    id: 'planejamento',
    title: 'Planejamento financeiro',
    from: 'professional',
    features: [
      { id: 'fluxo-caixa', label: 'Fluxo de caixa' },
      { id: 'receitas-despesas', label: 'Consolidação de receitas e despesas' },
      { id: 'categorizacao', label: 'Categorização de movimentações' },
      { id: 'poupanca', label: 'Análise da capacidade de poupança' },
      { id: 'projecoes', label: 'Projeções patrimoniais' },
      { id: 'cenarios', label: 'Simulação de cenários' },
    ],
  },
  {
    id: 'ia',
    title: 'Inteligência artificial',
    from: 'intelligence',
    features: [
      { id: 'monitor-ia', label: 'Monitor de investimentos por IA' },
      { id: 'noticias', label: 'Monitoramento de notícias' },
      { id: 'documentos', label: 'Monitoramento de documentos corporativos' },
      { id: 'hipoteses', label: 'Formulação de hipóteses econômicas' },
      { id: 'reacoes', label: 'Análise de reações de mercado' },
      { id: 'controle', label: 'Comparação com grupos de controle' },
      { id: 'relatorios', label: 'Relatórios diários de inteligência' },
      { id: 'riscos', label: 'Identificação de riscos e pontos de atenção' },
    ],
  },
] as const satisfies readonly {
  id: string;
  title: string;
  /** Primeiro plano em que a categoria está disponível (e todos os seguintes). */
  from: PlanId;
  features: readonly { id: string; label: string }[];
}[];

export const PLANS: readonly Plan[] = [
  {
    id: 'essential',
    name: 'Essential',
    pricePerClient: 10,
    description: 'Centralize o patrimônio dos seus clientes e acompanhe o desempenho de cada carteira.',
    cta: 'Conhecer o Essential',
    includesPrevious: false,
    highlights: [
      { label: 'Integração com B3 e Open Finance', covers: ['b3', 'open-finance'] },
      { label: 'Consolidação patrimonial', covers: ['visao-geral', 'multi-instituicoes', 'por-instituicao', 'por-classe'] },
      { label: 'Reconciliação de posições', covers: ['reconciliacao'] },
      { label: 'Cadastro de ativos externos', covers: ['ativos-externos'] },
      { label: 'Evolução patrimonial', covers: ['evolucao'] },
      { label: 'Rentabilidade e benchmarks', covers: ['rentabilidade', 'benchmarks'] },
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    pricePerClient: 15,
    description: 'Aprofunde suas análises e ofereça um planejamento financeiro mais completo.',
    badge: 'Recomendado',
    cta: 'Conhecer o Professional',
    includesPrevious: true,
    highlights: [
      { label: 'Indicadores avançados de risco', covers: ['volatilidade', 'sharpe', 'drawdown', 'beta'] },
      { label: 'Matriz de correlação', covers: ['correlacao'] },
      { label: 'Atribuição de performance', covers: ['atribuicao'] },
      { label: 'Alocação de referência', covers: ['alocacao'] },
      { label: 'Fluxo de caixa', covers: ['fluxo-caixa'] },
      { label: 'Projeções patrimoniais', covers: ['projecoes'] },
    ],
  },
  {
    id: 'intelligence',
    name: 'Intelligence',
    pricePerClient: 20,
    description: 'Incorpore inteligência artificial e pesquisa de mercado à rotina da sua equipe.',
    cta: 'Conhecer o Intelligence',
    includesPrevious: true,
    highlights: [
      { label: 'Monitor de investimentos por IA', covers: ['monitor-ia'] },
      { label: 'Monitoramento de notícias e documentos corporativos', covers: ['noticias', 'documentos'] },
      { label: 'Investigação de hipóteses econômicas', covers: ['hipoteses'] },
      { label: 'Análise de reações de mercado', covers: ['reacoes'] },
      { label: 'Relatórios diários de inteligência', covers: ['relatorios'] },
    ],
  },
];

export const PLAN_IDS = PLANS.map((p) => p.id);

export function getPlan(id: unknown): Plan | undefined {
  return PLANS.find((p) => p.id === id);
}

function planIndex(id: PlanId): number {
  return PLAN_IDS.indexOf(id);
}

/** Uma funcionalidade está no plano quando a categoria começa nele ou em um plano anterior. */
export function categoryIncluded(category: (typeof CATEGORIES)[number], plan: PlanId): boolean {
  return planIndex(category.from) <= planIndex(plan);
}

export function featureIncluded(feature: FeatureId, plan: PlanId): boolean {
  const category = CATEGORIES.find((c) => c.features.some((f) => f.id === feature));
  return !!category && categoryIncluded(category, plan);
}

/** Cobrança exclusivamente por cliente ativo: mensalidade = clientes × preço por cliente. */
export function monthlyPrice(plan: Pick<Plan, 'pricePerClient'>, clients: number): number {
  return clients * plan.pricePerClient;
}

const currency = new Intl.NumberFormat(PRICING.locale, {
  style: 'currency',
  currency: PRICING.currency,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const integer = new Intl.NumberFormat(PRICING.locale, { maximumFractionDigits: 0 });

export function formatBRL(value: number): string {
  return currency.format(Math.round(value));
}

export function formatCount(value: number): string {
  return integer.format(value);
}

export function clientsLabel(count: number): string {
  return `${formatCount(count)} ${count === 1 ? 'cliente' : 'clientes'}`;
}

export type ClientsParse =
  | { ok: true; value: number }
  | { ok: false; reason: 'empty' | 'invalid' | 'negative' | 'decimal' | 'below' | 'above'; suggestion?: number };

/**
 * Interpreta o campo de quantidade de clientes. Aceita inteiros com ou sem
 * separador de milhar ("1.500"); recusa negativos, decimais, zero e textos,
 * sugerindo o valor válido mais próximo quando houver um.
 */
export function parseClients(raw: string): ClientsParse {
  const s = raw.trim().replace(/\s+/g, '');
  if (!s) return { ok: false, reason: 'empty' };
  if (/^-/.test(s)) return { ok: false, reason: 'negative', suggestion: PRICING.minClients };
  let n: number;
  if (/^\d+$/.test(s)) n = Number(s);
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) n = Number(s.replace(/\./g, ''));
  else if (/^\d*[.,]\d+$/.test(s)) {
    const value = Number(s.replace(',', '.'));
    return { ok: false, reason: 'decimal', suggestion: clampClients(Math.round(value)) };
  } else return { ok: false, reason: 'invalid' };
  if (n < PRICING.minClients) return { ok: false, reason: 'below', suggestion: PRICING.minClients };
  if (n > PRICING.maxClients) return { ok: false, reason: 'above', suggestion: PRICING.maxClients };
  return { ok: true, value: n };
}

export function clampClients(n: number): number {
  if (!Number.isFinite(n)) return PRICING.initialClients;
  return Math.min(PRICING.maxClients, Math.max(PRICING.minClients, Math.round(n)));
}

/** Parâmetro de URL ou do formulário: inteiro estrito dentro dos limites; caso contrário, ignorado. */
export function parseClientsParam(value: unknown): number | undefined {
  const s = typeof value === 'number' ? String(value) : typeof value === 'string' ? value : '';
  if (!/^\d{1,6}$/.test(s)) return undefined;
  const n = Number(s);
  return n >= PRICING.minClients && n <= PRICING.maxClients ? n : undefined;
}

// ---------------------------------------------------------------------------
// Escala do slider: marcações equidistantes (1 · 10 · 25 · 50 · 100 · 200 · 500),
// interpolação linear entre elas. Faixas pequenas ficam tão precisas quanto as
// grandes; 50, o valor inicial, fica no centro.

const STOPS = [PRICING.minClients, ...PRICING.marks];
export const SLIDER_STEPS = (STOPS.length - 1) * 1000;

export function clientsToSlider(clients: number): number {
  if (clients <= STOPS[0]) return 0;
  for (let i = 1; i < STOPS.length; i++) {
    if (clients <= STOPS[i]) {
      const t = (clients - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1]);
      return Math.round((i - 1 + t) * 1000);
    }
  }
  return SLIDER_STEPS;
}

export function sliderToClients(position: number): number {
  const p = Math.min(SLIDER_STEPS, Math.max(0, position)) / 1000;
  const i = Math.min(STOPS.length - 2, Math.floor(p));
  const t = p - i;
  return Math.round(STOPS[i] + t * (STOPS[i + 1] - STOPS[i]));
}

/** Posição (0–1) de uma marcação no trilho do slider. */
export function markPosition(mark: number): number {
  return clientsToSlider(mark) / SLIDER_STEPS;
}
