// Django Wealth: precificação modular.
// O escritório contrata a consolidação patrimonial e acrescenta os módulos que quiser. A mensalidade
// é clientes ativos × preço da configuração, sem mensalidade mínima. Quando a soma dos módulos atinge
// o preço do pacote completo, vale o pacote: a cobrança segue sempre a opção mais vantajosa.
// Fonte única de preços e textos para o configurador, a página de demonstração e o e-mail comercial.
// Valores em centavos. Funções puras (sem I/O), compartilhadas entre cliente e servidor.

export const PRICING = {
  currency: 'BRL',
  locale: 'pt-BR',
  /** Preço do Django Wealth completo e teto por cliente, em centavos. */
  fullPackage: 8990,
  /** Diferença máxima por cliente, em centavos, para sugerir o pacote completo. */
  upgradeThreshold: 100,
  initialClients: 100,
  minClients: 1,
  /** Limite do campo numérico, para evitar valores absurdos. */
  maxClients: 100_000,
} as const;

export const FULL_PACKAGE_NAME = 'Django Wealth completo';

export type ModuleId = 'consolidacao' | 'fluxo-de-caixa' | 'inteligencia' | 'contexto' | 'monitor-ia';

export type WealthModule = {
  id: ModuleId;
  name: string;
  /** Preço por cliente ativo/mês, em centavos. */
  price: number;
  description: string;
  features: readonly string[];
  required?: boolean;
};

export const MODULES: readonly WealthModule[] = [
  {
    id: 'consolidacao',
    name: 'Consolidação patrimonial',
    price: 5990,
    required: true,
    description:
      'Consolide investimentos de diferentes instituições e acompanhe patrimônio, rentabilidade e alocação em uma única visão.',
    features: [
      'Integração com B3 e Open Finance.',
      'Consolidação de carteiras.',
      'Evolução patrimonial.',
      'Rentabilidade e benchmarks.',
      'Distribuição por ativos, classes e instituições.',
      'Exportação de dados.',
    ],
  },
  {
    id: 'fluxo-de-caixa',
    name: 'Fluxo de Caixa',
    price: 990,
    description:
      'Acompanhe receitas, despesas e movimentações financeiras para entender a liquidez de cada cliente.',
    features: ['Receitas e despesas.', 'Movimentações financeiras.', 'Aportes e resgates.', 'Histórico de fluxo de caixa.'],
  },
  {
    id: 'inteligencia',
    name: 'Inteligência',
    price: 990,
    description:
      'Aprofunde a análise dos investimentos e identifique relações, concentrações e riscos nas carteiras.',
    features: [
      'Análise individual de ativos.',
      'Indicadores financeiros.',
      'Correlação entre investimentos.',
      'Análise de concentração e risco.',
    ],
  },
  {
    id: 'contexto',
    name: 'Contexto',
    price: 990,
    description: 'Acompanhe notícias e acontecimentos relevantes para os investimentos de cada cliente.',
    features: [
      'Notícias relacionadas à carteira.',
      'Fatos relevantes.',
      'Eventos corporativos.',
      'Filtragem de informações por ativo.',
    ],
  },
  {
    id: 'monitor-ia',
    name: 'Monitor de IA',
    price: 1990,
    description:
      'Identifique possíveis oportunidades de investimento com inteligência artificial e análises contextualizadas para cada carteira.',
    features: [
      'Monitoramento de notícias e documentos corporativos.',
      'Identificação de hipóteses de investimento.',
      'Análise da reação do mercado.',
      'Avaliação de riscos e evidências.',
      'Análises personalizadas por carteira.',
    ],
  },
];

export const REQUIRED_MODULES = MODULES.filter((m) => m.required);
export const OPTIONAL_MODULES = MODULES.filter((m) => !m.required);

// ---------------------------------------------------------------------------
// Preço de uma configuração

export type Quote = {
  /** Módulos da configuração, na ordem do catálogo (os obrigatórios sempre entram). */
  modules: WealthModule[];
  /** O que o escritório efetivamente contrata: a plataforma inteira quando o pacote vale. */
  contracted: readonly WealthModule[];
  /** Soma dos preços individuais. */
  subtotal: number;
  discount: number;
  /** Valor cobrado por cliente ativo/mês. */
  total: number;
  /** O pacote completo é a opção mais vantajosa: toda a plataforma fica disponível. */
  fullPackage: boolean;
};

export function quote(ids: Iterable<ModuleId>): Quote {
  const chosen = new Set(ids);
  const modules = MODULES.filter((m) => m.required || chosen.has(m.id));
  const subtotal = modules.reduce((sum, m) => sum + m.price, 0);
  const total = Math.min(subtotal, PRICING.fullPackage);
  const fullPackage = subtotal >= PRICING.fullPackage;
  return { modules, contracted: fullPackage ? MODULES : modules, subtotal, discount: subtotal - total, total, fullPackage };
}

/** Referência comercial do pacote: soma de todos os módulos e desconto percentual. */
export const FULL_QUOTE = quote(MODULES.map((m) => m.id));
export const FULL_DISCOUNT_PERCENT = Math.round((FULL_QUOTE.discount / FULL_QUOTE.subtotal) * 100);

export function monthlyTotal(pricePerClient: number, clients: number): number {
  return pricePerClient * clients;
}

// ---------------------------------------------------------------------------
// Seleção no configurador
//
// A escolha manual fica separada do que o pacote concede. Sem isso, desmarcar um módulo de uma
// combinação ainda mais cara que o pacote o marcaria de novo, prendendo o usuário no completo.

export type Selection = {
  /** Módulos opcionais escolhidos pelo usuário. */
  manual: readonly ModuleId[];
  /** Módulos que o usuário retirou enquanto o pacote vale: não voltam a ser concedidos. */
  declined: readonly ModuleId[];
};

export const INITIAL_SELECTION: Selection = { manual: [], declined: [] };

export type ResolvedSelection = Quote & {
  /** Módulos concedidos pelo pacote, sem escolha manual. */
  granted: ModuleId[];
  /** Módulos retirados pelo usuário, mas disponíveis no pacote sem custo adicional. */
  available: WealthModule[];
};

export function resolveSelection({ manual, declined }: Selection): ResolvedSelection {
  const { fullPackage } = quote(manual);
  const rest = fullPackage ? OPTIONAL_MODULES.filter((m) => !manual.includes(m.id)) : [];
  const granted = rest.filter((m) => !declined.includes(m.id)).map((m) => m.id);
  return {
    ...quote([...manual, ...granted]),
    granted,
    available: rest.filter((m) => declined.includes(m.id)),
  };
}

export function toggleModule(selection: Selection, id: ModuleId): Selection {
  if (!OPTIONAL_MODULES.some((m) => m.id === id)) return selection;
  const { manual, declined } = selection;
  const selected = resolveSelection(selection).modules.some((m) => m.id === id);
  if (!selected) return { manual: [...manual, id], declined: declined.filter((d) => d !== id) };
  const next = manual.filter((m) => m !== id);
  // Fora do pacote não há concessão a recusar: a próxima vez que ele valer, libera tudo de novo.
  return { manual: next, declined: quote(next).fullPackage ? [...declined, id] : [] };
}

/**
 * Oportunidade de completar a plataforma: falta um único módulo para o pacote valer e a diferença
 * por cliente é mínima. `module` só vem preenchido quando há uma única opção a acrescentar.
 */
export function upgradeOffer({ modules, total, fullPackage }: Quote): { extra: number; module?: WealthModule } | null {
  const extra = PRICING.fullPackage - total;
  if (fullPackage || extra > PRICING.upgradeThreshold) return null;
  const missing = OPTIONAL_MODULES.filter((m) => !modules.includes(m));
  return { extra, module: missing.length === 1 ? missing[0] : undefined };
}

export function selectAll(): Selection {
  return { manual: OPTIONAL_MODULES.map((m) => m.id), declined: [] };
}

// ---------------------------------------------------------------------------
// Contexto comercial (URL da demonstração e formulário)

/** "consolidacao,fluxo-de-caixa" → módulos válidos na ordem do catálogo. Qualquer item desconhecido invalida. */
export function parseModulesParam(value: unknown): ModuleId[] | undefined {
  const items = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  if (!items.length || items.length > MODULES.length) return undefined;
  if (!items.every((item) => MODULES.some((m) => m.id === item))) return undefined;
  return quote(items as ModuleId[]).modules.map((m) => m.id);
}

/** Nome curto da configuração: "Django Wealth completo" ou "Consolidação patrimonial + 2 módulos". */
export function configurationLabel(ids: Iterable<ModuleId>): string {
  const { modules, fullPackage } = quote(ids);
  if (fullPackage) return FULL_PACKAGE_NAME;
  const base = REQUIRED_MODULES.map((m) => m.name).join(' + ');
  const extras = modules.filter((m) => !m.required);
  if (!extras.length) return base;
  return `${base} + ${extras.length === 1 ? extras[0].name : `${extras.length} módulos`}`;
}

// ---------------------------------------------------------------------------
// Formatação

const currency = new Intl.NumberFormat(PRICING.locale, { style: 'currency', currency: PRICING.currency });
const integer = new Intl.NumberFormat(PRICING.locale, { maximumFractionDigits: 0 });

/** Centavos → "R$ 59,90". */
export function formatCents(cents: number): string {
  return currency.format(Math.round(cents) / 100);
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

// ---------------------------------------------------------------------------
// Quantidade de clientes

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
