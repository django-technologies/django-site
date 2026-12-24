// Django Wealth: planos, preços e funcionalidades.
// Cada escritório contrata um único plano para toda a operação. A mensalidade é
// exclusivamente clientes ativos × preço do plano: sem mensalidade mínima, taxa de
// implantação, cobrança por instituição ou conexão Open Finance, nem desconto por volume.
// Fonte única para os cards, a tabela comparativa, o simulador e o contexto comercial
// enviado com a solicitação de demonstração: alterar aqui atualiza o site inteiro.
// Funções puras (sem I/O), compartilhadas entre cliente e servidor.

export const PRICING = {
  /** Exibe o aviso "Valores ilustrativos" (desligado: precificação definitiva). */
  illustrative: false,
  illustrativeLabel: 'Valores ilustrativos',
  currency: 'BRL',
  locale: 'pt-BR',
  /** Simulador: exemplo inicial, menor valor do campo, fim do slider e marcações de referência. */
  initialClients: 30,
  minClients: 1,
  sliderMax: 1000,
  marks: [10, 30, 50, 100, 300, 1000],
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
      { id: 'b3', label: 'Integração B3' },
      { id: 'open-finance', label: 'Open Finance' },
      { id: 'multi-institucional', label: 'Consolidação multi-institucional' },
      { id: 'internacionais', label: 'Investimentos nacionais e internacionais' },
      { id: 'evolucao', label: 'Evolução patrimonial' },
      { id: 'rentabilidade', label: 'Rentabilidade e benchmarks' },
      { id: 'alocacao', label: 'Alocação de ativos' },
      { id: 'posicoes', label: 'Análise das posições' },
      { id: 'fees', label: 'Gestão e cálculo de fees' },
      { id: 'exportacao', label: 'Exportação de relatórios' },
    ],
  },
  {
    id: 'fluxo-caixa',
    title: 'Fluxo de caixa',
    from: 'professional',
    features: [
      { id: 'entradas-despesas', label: 'Consolidação de entradas e despesas' },
      { id: 'categorizacao', label: 'Categorização de movimentações' },
      { id: 'evolucao-fluxo', label: 'Evolução mensal do fluxo financeiro' },
      { id: 'aportes', label: 'Acompanhamento de aportes' },
    ],
  },
  {
    id: 'quantitativa',
    title: 'Inteligência quantitativa',
    from: 'professional',
    features: [
      { id: 'terminal', label: 'Terminal de análise de ativos' },
      { id: 'historico', label: 'Histórico de operações e proventos' },
      { id: 'correlacao', label: 'Matriz de correlação' },
      { id: 'cambial', label: 'Exposição cambial' },
      { id: 'concentracao', label: 'Análise de concentração' },
      { id: 'volatilidade', label: 'Volatilidade e drawdown' },
    ],
  },
  {
    id: 'contexto',
    title: 'Contexto de mercado',
    from: 'intelligence',
    features: [
      { id: 'noticias-carteiras', label: 'Notícias relacionadas às carteiras' },
      { id: 'noticias-investimento', label: 'Notícias por investimento' },
      { id: 'ativos-citados', label: 'Identificação dos ativos citados' },
    ],
  },
  {
    id: 'monitor',
    title: 'Monitor de IA',
    from: 'intelligence',
    features: [
      { id: 'monitor-ia', label: 'Monitor de investimentos por IA' },
      { id: 'hipoteses', label: 'Formulação de hipóteses de investimento' },
      { id: 'reacao', label: 'Avaliação da reação do mercado' },
      { id: 'evidencias', label: 'Análise de evidências' },
      { id: 'riscos', label: 'Identificação de riscos' },
      { id: 'relatorios', label: 'Relatórios de investigação' },
      { id: 'marcos', label: 'Próximos marcos e verificações' },
    ],
  },
  {
    id: 'suporte',
    title: 'Implantação e suporte',
    from: 'essential',
    features: [
      { id: 'onboarding', label: 'Onboarding' },
      { id: 'whatsapp', label: 'Atendimento humano por WhatsApp' },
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
    pricePerClient: 59,
    description: 'Consolide e acompanhe o patrimônio dos seus clientes em um único lugar.',
    cta: 'Agendar demonstração',
    includesPrevious: false,
    highlights: [
      { label: 'Integração com B3 e Open Finance', covers: ['b3', 'open-finance'] },
      { label: 'Consolidação patrimonial multi-institucional', covers: ['multi-institucional'] },
      { label: 'Investimentos nacionais e internacionais', covers: ['internacionais'] },
      { label: 'Evolução patrimonial e rentabilidade', covers: ['evolucao', 'rentabilidade'] },
      { label: 'Comparação com benchmarks', covers: ['rentabilidade'] },
      { label: 'Alocação e análise de ativos', covers: ['alocacao', 'posicoes'] },
      { label: 'Gestão e cálculo de fees', covers: ['fees'] },
      { label: 'Exportação de relatórios', covers: ['exportacao'] },
      { label: 'Onboarding', covers: ['onboarding'] },
      { label: 'Atendimento humano por WhatsApp', covers: ['whatsapp'] },
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    pricePerClient: 79,
    description: 'Amplie sua análise com planejamento financeiro e inteligência quantitativa.',
    badge: 'Recomendado',
    cta: 'Agendar demonstração',
    includesPrevious: true,
    highlights: [
      { label: 'Fluxo de caixa consolidado', covers: ['entradas-despesas', 'evolucao-fluxo'] },
      { label: 'Categorização de receitas e despesas', covers: ['categorizacao'] },
      { label: 'Acompanhamento de aportes', covers: ['aportes'] },
      { label: 'Terminal de análise de ativos', covers: ['terminal'] },
      { label: 'Histórico de operações e proventos', covers: ['historico'] },
      { label: 'Matriz de correlação', covers: ['correlacao'] },
      { label: 'Análise de risco, concentração e exposição cambial', covers: ['volatilidade', 'concentracao', 'cambial'] },
    ],
  },
  {
    id: 'intelligence',
    name: 'Intelligence',
    pricePerClient: 99,
    description: 'Investigue acontecimentos de mercado e identifique oportunidades com inteligência artificial.',
    cta: 'Agendar demonstração',
    includesPrevious: true,
    highlights: [
      { label: 'Notícias relacionadas às carteiras', covers: ['noticias-carteiras'] },
      { label: 'Monitor de investimentos por IA', covers: ['monitor-ia'] },
      { label: 'Formulação de hipóteses de investimento', covers: ['hipoteses'] },
      { label: 'Avaliação da reação do mercado', covers: ['reacao'] },
      { label: 'Investigação de evidências e riscos', covers: ['evidencias', 'riscos'] },
      { label: 'Relatórios com conclusões fundamentadas', covers: ['relatorios'] },
      { label: 'Acompanhamento de eventos relevantes', covers: ['marcos', 'noticias-investimento'] },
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

export function activeClientsLabel(count: number): string {
  return `${formatCount(count)} ${count === 1 ? 'cliente ativo' : 'clientes ativos'}`;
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
// Escala do slider: marcações equidistantes (1 · 10 · 30 · 50 · 100 · 300 · 1.000),
// interpolação linear entre elas. Faixas pequenas ficam tão precisas quanto as
// grandes, e o slider cobre de escritórios pequenos a operações maiores.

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
