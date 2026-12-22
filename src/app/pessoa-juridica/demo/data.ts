/**
 * Camada de dados simulados da demonstração do Django Wealth.
 *
 * Tudo é derivado de forma determinística (gerador com semente fixa, executado uma única vez na
 * carga do módulo — nunca durante a renderização):
 *
 * - Uma única série diária de retornos de mercado e de movimentações (aportes e resgates).
 * - O patrimônio é reconstruído a partir dessas duas séries e termina exatamente em `TOTAL`.
 * - Todos os períodos (1M a 24M) são recortes da mesma série.
 * - Rentabilidade é calculada por cotas (TWR), separando ganho de mercado e movimentações.
 * - Os 86 clientes somam exatamente `TOTAL`; suas posições por classe somam exatamente a alocação
 *   consolidada.
 */
import { createRandom } from './random';

/* ------------------------------------------------------------------------------------------------
   Parâmetros do cenário
   ---------------------------------------------------------------------------------------------- */

/** Data-base da demonstração (último pregão da série). */
export const REFERENCE_DATE = '2026-12-18';
/** Patrimônio consolidado na data-base. */
export const TOTAL = 248_750_000;
export const CLIENT_COUNT = 86;
/** Rentabilidade (TWR) dos últimos 12 meses. */
export const TARGET_RETURN_12M = 0.1015;
/** Rentabilidade (TWR) dos 12 meses anteriores. */
export const TARGET_RETURN_PRIOR_12M = 0.0738;
/** Captação líquida dos últimos 12 meses. */
export const TARGET_FLOW_12M = 12_480_000;

export type PeriodId = '1M' | '3M' | '6M' | '12M' | '24M';
export const PERIODS: readonly { id: PeriodId; months: number; label: string }[] = [
  { id: '1M', months: 1, label: '1 mês' },
  { id: '3M', months: 3, label: '3 meses' },
  { id: '6M', months: 6, label: '6 meses' },
  { id: '12M', months: 12, label: '12 meses' },
  { id: '24M', months: 24, label: '24 meses' },
];
export const DEFAULT_PERIOD: PeriodId = '12M';

/* ------------------------------------------------------------------------------------------------
   Datas (UTC, ISO yyyy-mm-dd)
   ---------------------------------------------------------------------------------------------- */

const toDate = (iso: string) => new Date(iso + 'T00:00:00Z');
const toISO = (d: Date) => d.toISOString().slice(0, 10);

/** Mesma data `months` meses antes, ajustando o dia para o fim do mês quando necessário. */
export function monthsBefore(iso: string, months: number) {
  const d = toDate(iso);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d.getUTCDate(), last));
  return toISO(target);
}

function businessDays(from: string, to: string) {
  const days: string[] = [];
  for (let d = toDate(from); d <= toDate(to); d.setUTCDate(d.getUTCDate() + 1)) {
    const w = d.getUTCDay();
    if (w !== 0 && w !== 6) days.push(toISO(d));
  }
  return days;
}

/* ------------------------------------------------------------------------------------------------
   Classes, instituições e ativos
   ---------------------------------------------------------------------------------------------- */

export type AssetClassId = 'renda-fixa' | 'acoes' | 'fundos' | 'internacional' | 'alternativos';
export type AssetClass = { id: AssetClassId; name: string; share: number; color: string };

/** Alocação consolidada (percentuais inteiros que somam 100). */
export const assetClasses: readonly AssetClass[] = [
  { id: 'renda-fixa', name: 'Renda fixa', share: 42, color: '#0f3d2e' },
  { id: 'acoes', name: 'Ações', share: 23, color: '#2f9e44' },
  { id: 'fundos', name: 'Fundos', share: 18, color: '#1f6f78' },
  { id: 'internacional', name: 'Internacional', share: 10, color: '#8fcf7e' },
  { id: 'alternativos', name: 'Alternativos', share: 7, color: '#a8b0aa' },
];

/** Origem de cada registro recebido pela plataforma. */
export type Source = 'B3' | 'Open Finance' | 'Extrato da instituição' | 'Documento enviado';

/** Grupos exibidos na distribuição por instituição (as menores são agrupadas em "Outras"). */
export type InstitutionGroupId = 'btg' | 'xp' | 'itau' | 'inter' | 'outras';
export const institutionGroups: readonly { id: InstitutionGroupId; name: string }[] = [
  { id: 'btg', name: 'BTG Pactual' },
  { id: 'xp', name: 'XP Investimentos' },
  { id: 'itau', name: 'Itaú' },
  { id: 'inter', name: 'Banco Inter' },
  { id: 'outras', name: 'Outras instituições' },
];

/**
 * Instituições de custódia ilustrativas. Os nomes servem apenas para tornar a demonstração realista e
 * não indicam parceria comercial.
 */
export type InstitutionId = 'btg' | 'xp' | 'itau' | 'inter' | 'exterior' | 'cooperativa' | 'declarados';
export type Institution = { id: InstitutionId; name: string; kind: string; group: InstitutionGroupId };
export const institutions: readonly Institution[] = [
  { id: 'btg', name: 'BTG Pactual', kind: 'Banco de investimento', group: 'btg' },
  { id: 'xp', name: 'XP Investimentos', kind: 'Corretora', group: 'xp' },
  { id: 'itau', name: 'Itaú', kind: 'Banco', group: 'itau' },
  { id: 'inter', name: 'Banco Inter', kind: 'Banco', group: 'inter' },
  { id: 'exterior', name: 'Custódia no exterior', kind: 'Conta internacional', group: 'outras' },
  { id: 'cooperativa', name: 'Cooperativa de crédito', kind: 'Cooperativa', group: 'outras' },
  { id: 'declarados', name: 'Bens declarados', kind: 'Registro documental', group: 'outras' },
];
const BROKERS: readonly InstitutionId[] = ['btg', 'xp', 'itau', 'inter'];

export type AssetKind =
  | 'Título público'
  | 'Título bancário'
  | 'Debênture'
  | 'Ação'
  | 'ETF'
  | 'Fundo de investimento'
  | 'Fundo imobiliário'
  | 'Título no exterior'
  | 'Imóvel'
  | 'Participação'
  | 'Ouro';
export type Asset = {
  id: string;
  name: string;
  description: string;
  classId: AssetClassId;
  kind: AssetKind;
  /** Preço (ou PU) de referência na data-base; presente quando a posição tem quantidade. */
  price?: number;
  quantityDecimals?: number;
  indexer?: string;
  maturity?: string;
  institutions: readonly InstitutionId[];
  source: Source;
  /** Patrimônio mínimo do cliente para possuir o ativo. */
  minClientTotal?: number;
};

const ALL_BROKERS = BROKERS;
export const assets: readonly Asset[] = [
  // Renda fixa
  { id: 'tesouro-ipca-2035', name: 'Tesouro IPCA+ 2035', description: 'Título público indexado à inflação', classId: 'renda-fixa', kind: 'Título público', price: 3410.27, quantityDecimals: 2, indexer: 'IPCA + 6,18% a.a.', maturity: '2035-05-15', institutions: ['xp', 'btg', 'itau'], source: 'B3' },
  { id: 'tesouro-selic-2029', name: 'Tesouro Selic 2029', description: 'Título público pós-fixado', classId: 'renda-fixa', kind: 'Título público', price: 16120.45, quantityDecimals: 2, indexer: 'Selic + 0,07% a.a.', maturity: '2029-03-01', institutions: ALL_BROKERS, source: 'B3' },
  { id: 'tesouro-pre-2031', name: 'Tesouro Prefixado 2031', description: 'Título público prefixado', classId: 'renda-fixa', kind: 'Título público', price: 612.8, quantityDecimals: 2, indexer: 'Prefixado 13,42% a.a.', maturity: '2031-01-01', institutions: ['xp', 'btg'], source: 'B3' },
  { id: 'cdb-inter', name: 'CDB Banco Inter', description: 'Certificado de depósito bancário', classId: 'renda-fixa', kind: 'Título bancário', indexer: '104% do CDI', maturity: '2028-07-17', institutions: ['inter'], source: 'Open Finance' },
  { id: 'lci-itau', name: 'LCI Itaú', description: 'Letra de crédito imobiliário', classId: 'renda-fixa', kind: 'Título bancário', indexer: '93% do CDI', maturity: '2027-09-20', institutions: ['itau'], source: 'Open Finance' },
  { id: 'lca-btg', name: 'LCA BTG Pactual', description: 'Letra de crédito do agronegócio', classId: 'renda-fixa', kind: 'Título bancário', indexer: '95% do CDI', maturity: '2027-04-12', institutions: ['btg'], source: 'Open Finance' },
  { id: 'debenture-infra-2032', name: 'Debênture Incentivada Infra 2032', description: 'Debênture de infraestrutura (isenta de IR)', classId: 'renda-fixa', kind: 'Debênture', price: 1063.4, indexer: 'IPCA + 6,85% a.a.', maturity: '2032-10-15', institutions: ['xp', 'btg'], source: 'B3', minClientTotal: 2_000_000 },
  { id: 'cdb-cooperativa', name: 'CDB Cooperativa', description: 'Certificado de depósito cooperativo', classId: 'renda-fixa', kind: 'Título bancário', indexer: '110% do CDI', maturity: '2027-11-30', institutions: ['cooperativa'], source: 'Extrato da instituição' },
  // Ações
  { id: 'petr4', name: 'PETR4', description: 'Petrobras PN', classId: 'acoes', kind: 'Ação', price: 37.84, institutions: ALL_BROKERS, source: 'B3' },
  { id: 'vale3', name: 'VALE3', description: 'Vale ON', classId: 'acoes', kind: 'Ação', price: 58.62, institutions: ALL_BROKERS, source: 'B3' },
  { id: 'itub4', name: 'ITUB4', description: 'Itaú Unibanco PN', classId: 'acoes', kind: 'Ação', price: 36.95, institutions: ALL_BROKERS, source: 'B3' },
  { id: 'wege3', name: 'WEGE3', description: 'WEG ON', classId: 'acoes', kind: 'Ação', price: 52.18, institutions: ALL_BROKERS, source: 'B3' },
  { id: 'bbas3', name: 'BBAS3', description: 'Banco do Brasil ON', classId: 'acoes', kind: 'Ação', price: 27.41, institutions: ALL_BROKERS, source: 'B3' },
  { id: 'prio3', name: 'PRIO3', description: 'PRIO ON', classId: 'acoes', kind: 'Ação', price: 44.73, institutions: ALL_BROKERS, source: 'B3' },
  { id: 'eqtl3', name: 'EQTL3', description: 'Equatorial ON', classId: 'acoes', kind: 'Ação', price: 33.26, institutions: ALL_BROKERS, source: 'B3' },
  { id: 'bova11', name: 'BOVA11', description: 'ETF de Ibovespa', classId: 'acoes', kind: 'ETF', price: 132.5, institutions: ALL_BROKERS, source: 'B3' },
  // Fundos
  { id: 'fundo-macro', name: 'Multimercado Macro FIC FIM', description: 'Fundo multimercado', classId: 'fundos', kind: 'Fundo de investimento', institutions: ['btg', 'xp', 'itau'], source: 'Open Finance' },
  { id: 'fundo-credito', name: 'Crédito Privado FIC FIRF CP', description: 'Fundo de crédito privado', classId: 'fundos', kind: 'Fundo de investimento', institutions: ['btg', 'xp', 'itau'], source: 'Open Finance' },
  { id: 'fundo-acoes', name: 'Ações Valor FIC FIA', description: 'Fundo de ações', classId: 'fundos', kind: 'Fundo de investimento', institutions: ['btg', 'xp'], source: 'Open Finance' },
  { id: 'fundo-di', name: 'Renda Fixa DI FIRF', description: 'Fundo de renda fixa', classId: 'fundos', kind: 'Fundo de investimento', institutions: ['itau', 'inter', 'btg'], source: 'Open Finance' },
  { id: 'fii-logistica', name: 'FII Logística', description: 'Fundo imobiliário de galpões logísticos', classId: 'fundos', kind: 'Fundo imobiliário', price: 98.4, institutions: ['xp', 'btg', 'inter'], source: 'B3' },
  // Internacional
  { id: 'ivvb11', name: 'IVVB11', description: 'ETF de S&P 500 negociado na B3', classId: 'internacional', kind: 'ETF', price: 368.2, institutions: ['xp', 'btg', 'inter'], source: 'B3' },
  { id: 'etf-world', name: 'ETF MSCI World', description: 'ETF de ações globais', classId: 'internacional', kind: 'ETF', price: 112.35 * 5.42, institutions: ['exterior'], source: 'Extrato da instituição' },
  { id: 'treasury-2034', name: 'Treasury Note 2034', description: 'Título do Tesouro americano', classId: 'internacional', kind: 'Título no exterior', indexer: 'Prefixado 4,25% a.a. (USD)', maturity: '2034-11-15', institutions: ['exterior'], source: 'Extrato da instituição', minClientTotal: 1_800_000 },
  { id: 'fundo-global', name: 'Global Equities FIC FIA IE', description: 'Fundo de investimento no exterior', classId: 'internacional', kind: 'Fundo de investimento', institutions: ['btg', 'xp'], source: 'Open Finance' },
  // Alternativos
  { id: 'imovel-sp', name: 'Imóvel comercial — São Paulo', description: 'Sala comercial declarada pelo cliente', classId: 'alternativos', kind: 'Imóvel', institutions: ['declarados'], source: 'Documento enviado', minClientTotal: 3_000_000 },
  { id: 'imovel-bh', name: 'Imóvel residencial — Belo Horizonte', description: 'Imóvel residencial para renda', classId: 'alternativos', kind: 'Imóvel', institutions: ['declarados'], source: 'Documento enviado', minClientTotal: 2_200_000 },
  { id: 'private-equity', name: 'Private Equity Fundo II', description: 'Participação em fundo fechado', classId: 'alternativos', kind: 'Participação', institutions: ['declarados'], source: 'Documento enviado', minClientTotal: 4_000_000 },
  { id: 'ouro', name: 'Ouro', description: 'Ouro físico custodiado', classId: 'alternativos', kind: 'Ouro', price: 612.4, quantityDecimals: 0, institutions: ['cooperativa'], source: 'Extrato da instituição' },
  { id: 'fundo-venture', name: 'Venture Capital FIP', description: 'Fundo de participações', classId: 'alternativos', kind: 'Participação', institutions: ['btg', 'xp'], source: 'Open Finance', minClientTotal: 2_500_000 },
];

export const classTotal = (id: AssetClassId) =>
  (TOTAL * assetClasses.find((c) => c.id === id)!.share) / 100;

/* ------------------------------------------------------------------------------------------------
   Série histórica: retornos de mercado, movimentações e patrimônio
   ---------------------------------------------------------------------------------------------- */

export type HistoryPoint = { date: string; value: number };
export type Movement = { date: string; deposits: number; withdrawals: number; net: number };

const random = createRandom(20261218);

const SERIES_START = monthsBefore(REFERENCE_DATE, 24);
const PRIOR_12M_START = monthsBefore(REFERENCE_DATE, 12);
const days = businessDays(SERIES_START, REFERENCE_DATE);

/** Trechos de estresse e recuperação, somados ao retorno diário (fração ao dia). */
const REGIMES: readonly [from: string, to: string, drift: number][] = [
  ['2025-03-03', '2025-04-17', -0.0019],
  ['2025-04-22', '2025-06-13', 0.0016],
  ['2025-09-15', '2025-10-10', -0.0012],
  ['2026-02-23', '2026-04-08', -0.0021],
  ['2026-04-09', '2026-05-29', 0.0019],
  ['2026-08-03', '2026-08-28', -0.0011],
];

function rawReturn(date: string) {
  const drift = REGIMES.reduce((sum, [from, to, d]) => (date >= from && date <= to ? sum + d : sum), 0);
  return 0.00028 + drift + 0.0036 * random.normal();
}

/** Retorno diário de mercado (índice 0 é a data-base inicial e não tem retorno). */
const dailyReturns: number[] = days.map((date, i) => (i === 0 ? 0 : rawReturn(date)));

// Normaliza cada bloco de 12 meses para a rentabilidade-alvo, preservando o formato da série.
function normalize(from: number, to: number, target: number) {
  let growth = 1;
  for (let i = from; i <= to; i++) growth *= 1 + dailyReturns[i];
  const k = Math.pow((1 + target) / growth, 1 / (to - from + 1));
  for (let i = from; i <= to; i++) dailyReturns[i] = (1 + dailyReturns[i]) * k - 1;
}
const split = lastIndexOnOrBefore(PRIOR_12M_START);
normalize(1, split, TARGET_RETURN_PRIOR_12M);
normalize(split + 1, days.length - 1, TARGET_RETURN_12M);

function lastIndexOnOrBefore(date: string) {
  let index = 0;
  for (let i = 0; i < days.length; i++) if (days[i] <= date) index = i;
  return index;
}

// Movimentações: dois lançamentos por mês (em torno dos dias 8 e 22), em reais inteiros.
const movementList: Movement[] = [];
{
  const months = new Set(days.map((d) => d.slice(0, 7)));
  for (const month of months) {
    for (const day of [8, 22]) {
      const date = days.find((d) => d.startsWith(month) && Number(d.slice(8)) >= day);
      if (!date || date === days[0]) continue;
      const deposits = Math.round((1_050_000 + 700_000 * random.next()) / 1000) * 1000;
      const withdrawals = Math.round((520_000 + 720_000 * random.next()) / 1000) * 1000;
      movementList.push({ date, deposits, withdrawals, net: deposits - withdrawals });
    }
  }
  // Distribui a diferença entre os aportes dos últimos 12 meses para que a captação líquida da
  // janela seja exatamente a meta (em múltiplos de R$ 1.000; o último lançamento fecha a conta).
  const window = movementList.filter((m) => m.date > PRIOR_12M_START);
  const residual = TARGET_FLOW_12M - window.reduce((s, m) => s + m.net, 0);
  const share = Math.round(residual / window.length / 1000) * 1000;
  window.forEach((m, k) => {
    const delta = k === window.length - 1 ? residual - share * (window.length - 1) : share;
    m.deposits += delta;
    m.net += delta;
  });
}
export const movements: readonly Movement[] = movementList;

const flowByDate = new Map<string, number>();
for (const m of movementList) flowByDate.set(m.date, (flowByDate.get(m.date) ?? 0) + m.net);

/** Patrimônio a partir de um valor inicial: P(t) = P(t-1)·(1 + r(t)) + fluxo(t). */
function rollForward(start: number) {
  const values = [start];
  for (let i = 1; i < days.length; i++)
    values.push(values[i - 1] * (1 + dailyReturns[i]) + (flowByDate.get(days[i]) ?? 0));
  return values;
}
// O patrimônio final é linear no inicial: resolve o inicial que leva exatamente ao TOTAL.
const withoutStart = rollForward(0);
let growthAll = 1;
for (let i = 1; i < days.length; i++) growthAll *= 1 + dailyReturns[i];
const values = rollForward((TOTAL - withoutStart[withoutStart.length - 1]) / growthAll);

export const history: readonly HistoryPoint[] = days.map((date, i) => ({
  date,
  value: i === days.length - 1 ? TOTAL : values[i],
}));
/** Retornos diários de mercado alinhados a `history` (o primeiro é 0). */
export const returns: readonly number[] = dailyReturns;

/* ------------------------------------------------------------------------------------------------
   Resumo por período
   ---------------------------------------------------------------------------------------------- */

export type PeriodSummary = {
  id: PeriodId;
  start: string;
  end: string;
  points: readonly HistoryPoint[];
  startValue: number;
  endValue: number;
  /** Variação patrimonial = fim − início (inclui movimentações). */
  variation: number;
  /** Captação líquida = aportes − resgates no período. */
  netFlow: number;
  deposits: number;
  withdrawals: number;
  /** Resultado de mercado = variação − captação líquida. */
  marketGain: number;
  /** Rentabilidade por cotas (TWR), sem efeito das movimentações. */
  return: number;
};

const summaries = new Map<PeriodId, PeriodSummary>();
export function periodSummary(id: PeriodId): PeriodSummary {
  const cached = summaries.get(id);
  if (cached) return cached;
  const months = PERIODS.find((p) => p.id === id)!.months;
  const from = lastIndexOnOrBefore(monthsBefore(REFERENCE_DATE, months));
  const end = history.length - 1;
  let growth = 1;
  for (let i = from + 1; i <= end; i++) growth *= 1 + returns[i];
  const inWindow = movements.filter((m) => m.date > history[from].date && m.date <= REFERENCE_DATE);
  const deposits = inWindow.reduce((s, m) => s + m.deposits, 0);
  const withdrawals = inWindow.reduce((s, m) => s + m.withdrawals, 0);
  const startValue = history[from].value;
  const summary: PeriodSummary = {
    id,
    start: history[from].date,
    end: REFERENCE_DATE,
    points: history.slice(from),
    startValue,
    endValue: TOTAL,
    variation: TOTAL - startValue,
    netFlow: deposits - withdrawals,
    deposits,
    withdrawals,
    marketGain: TOTAL - startValue - (deposits - withdrawals),
    return: growth - 1,
  };
  summaries.set(id, summary);
  return summary;
}

/* ------------------------------------------------------------------------------------------------
   Clientes, carteiras e posições
   ---------------------------------------------------------------------------------------------- */

export type Profile = 'Conservador' | 'Moderado' | 'Arrojado';
export type Client = {
  id: string;
  name: string;
  initials: string;
  profile: Profile;
  /** Patrimônio atual, em reais inteiros. */
  total: number;
  allocation: Record<AssetClassId, number>;
  /** Última atualização das posições (ISO local, sem fuso). */
  updatedAt: string;
  returns: Record<PeriodId, number>;
  /** Instituições em que o cliente tem posições (derivado das posições). */
  institutionIds: InstitutionId[];
};
export type Portfolio = { id: string; clientId: string; name: string };
export type Position = {
  id: string;
  portfolioId: string;
  clientId: string;
  assetId: string;
  classId: AssetClassId;
  institutionId: InstitutionId;
  /** Posição financeira atual, em reais inteiros. */
  value: number;
  /** Valor aplicado (custo de aquisição), em reais inteiros. */
  invested: number;
  quantity?: number;
  averagePrice?: number;
  source: Source;
  updatedAt: string;
  /** Rentabilidade da posição em cada período. */
  returns: Record<PeriodId, number>;
  /**
   * Quando a mesma posição também é reportada pelo Open Finance: o registro duplicado é
   * reconciliado e contabilizado uma única vez (prevalece o registro da B3, mais recente).
   */
  duplicate?: { source: 'Open Finance'; value: number; quantity?: number; date: string };
};

const FEATURED = ['Marina Vieira', 'Carlos Lima', 'Luiza Ribeiro', 'Rafael Mendes', 'Fernanda Costa'];
const FIRST = [
  'Ana', 'Bruno', 'Camila', 'Daniel', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João',
  'Larissa', 'Lucas', 'Mariana', 'Mateus', 'Natália', 'Otávio', 'Paula', 'Renato', 'Sofia', 'Thiago',
  'Vanessa', 'Vinícius', 'Beatriz', 'Gustavo', 'Helena', 'Igor', 'Juliana', 'Leonardo', 'Manuela', 'Nicolas',
];
const LAST = [
  'Albuquerque', 'Barros', 'Cardoso', 'Duarte', 'Esteves', 'Freitas', 'Guimarães', 'Monteiro', 'Nogueira',
  'Pacheco', 'Queiroz', 'Rezende', 'Sampaio', 'Teixeira', 'Valente', 'Moraes', 'Assis', 'Brandão', 'Coelho',
  'Fonseca', 'Lacerda', 'Macedo', 'Pires', 'Siqueira', 'Tavares', 'Vasconcelos', 'Azevedo',
];
const FEATURED_PROFILES: readonly Profile[] = ['Moderado', 'Conservador', 'Arrojado', 'Moderado', 'Conservador'];
const PROFILE_MIX: Record<Profile, number[]> = {
  Conservador: [62, 9, 19, 5, 5],
  Moderado: [41, 23, 18, 11, 7],
  Arrojado: [21, 37, 16, 16, 10],
};
const PROFILE_BETA: Record<Profile, number> = { Conservador: 0.72, Moderado: 1, Arrojado: 1.34 };

function clientNames() {
  const names = [...FEATURED];
  for (let k = 0; names.length < CLIENT_COUNT; k++) {
    const name = FIRST[(k * 7) % FIRST.length] + ' ' + LAST[(k * 11 + 3) % LAST.length];
    if (!names.includes(name)) names.push(name);
  }
  return names;
}

/** Arredonda valores para inteiros preservando a soma (maiores restos). */
function roundPreservingSum(values: number[], sum: number) {
  const floors = values.map(Math.floor);
  let missing = sum - floors.reduce((s, v) => s + v, 0);
  const order = values.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = 0; missing > 0; k = (k + 1) % order.length, missing--) floors[order[k][1]]++;
  return floors;
}

const clientList: Client[] = [];
const positionList: Position[] = [];
const portfolioList: Portfolio[] = [];
{
  const names = clientNames();
  // Patrimônio por cliente: distribuição concentrada, em múltiplos de R$ 10.000, somando TOTAL.
  const weights = names.map((_, i) => Math.pow(i + 4, -0.85) * (0.9 + 0.2 * random.next()));
  const weightSum = weights.reduce((s, w) => s + w, 0);
  const totals = weights.map((w) => Math.round((w / weightSum) * (TOTAL / 10_000)) * 10_000);
  totals[10] += TOTAL - totals.reduce((s, v) => s + v, 0);

  // Perfis: ~35% conservador, ~40% moderado, ~25% arrojado.
  const profiles = names.map((_, i): Profile => {
    if (i < FEATURED_PROFILES.length) return FEATURED_PROFILES[i];
    const u = random.next();
    return u < 0.35 ? 'Conservador' : u < 0.75 ? 'Moderado' : 'Arrojado';
  });
  const classIds = assetClasses.map((c) => c.id);
  const columnTotals = classIds.map(classTotal);

  // Matriz cliente × classe: começa pelo perfil e é ajustada (IPF) às somas de linhas e colunas.
  const matrix = names.map((_, i) =>
    PROFILE_MIX[profiles[i]].map((share) => share * (0.85 + 0.3 * random.next())),
  );
  for (let iteration = 0; iteration < 400; iteration++) {
    matrix.forEach((row, i) => {
      const s = row.reduce((a, b) => a + b, 0);
      row.forEach((v, j) => (row[j] = (v * totals[i]) / s));
    });
    classIds.forEach((_, j) => {
      const s = matrix.reduce((a, row) => a + row[j], 0);
      matrix.forEach((row) => (row[j] = (row[j] * columnTotals[j]) / s));
    });
  }
  // Inteiros: cada linha preserva o patrimônio do cliente; o maior cliente absorve o resíduo das
  // colunas, de modo que linhas e colunas fechem exatamente.
  const integer = matrix.map((row, i) => (i === 0 ? row : roundPreservingSum(row, totals[i])));
  integer[0] = columnTotals.map((total, j) => total - integer.slice(1).reduce((s, row) => s + row[j], 0));

  const summaries12 = PERIODS.map((p) => [p, periodSummary(p.id)] as const);
  const idiosyncratic = names.map(() => random.normal());

  names.forEach((name, i) => {
    const id = 'cli-' + String(i + 1).padStart(3, '0');
    const allocation = Object.fromEntries(classIds.map((c, j) => [c, integer[i][j]])) as Record<
      AssetClassId,
      number
    >;
    // Atualizações: maioria em 18/12, algumas em 17/12 e 16/12.
    const day = i % 11 === 6 ? 16 : i % 5 === 4 ? 17 : 18;
    const minutes = day === 18 ? 8 * 60 + 5 + ((i * 37) % 170) : 14 * 60 + ((i * 53) % 280);
    const updatedAt = `2026-12-${day}T${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(
      minutes % 60,
    ).padStart(2, '0')}`;
    clientList.push({
      id,
      name,
      initials: name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      profile: profiles[i],
      total: totals[i],
      allocation,
      updatedAt,
      returns: {} as Record<PeriodId, number>,
      institutionIds: [],
    });

    portfolioList.push({ id: 'car-' + String(i + 1).padStart(3, '0'), clientId: id, name: 'Carteira consolidada' });
  });

  // Rentabilidade de cada cliente: sensibilidade ao mercado conforme o perfil, mais um componente
  // próprio; a média ponderada pelo patrimônio coincide com a rentabilidade consolidada.
  for (const [period, summary] of summaries12) {
    const scale = 0.022 * Math.sqrt(period.months / 12);
    const raw = clientList.map((c, i) => summary.return * PROFILE_BETA[c.profile] + scale * idiosyncratic[i]);
    const mean = raw.reduce((s, r, i) => s + r * clientList[i].total, 0) / TOTAL;
    clientList.forEach((c, i) => (c.returns[period.id] = raw[i] + summary.return - mean));
  }
}

/* ------------------------------------------------------------------------------------------------
   Carteiras individuais: posições por ativo e instituição
   ----------------------------------------------------------------------------------------------
   Geradas com uma semente própria por cliente, depois de patrimônio, alocação e rentabilidades já
   definidos: as posições apenas detalham esses números, sem alterá-los.
   - As posições de cada classe somam exatamente a alocação do cliente na classe.
   - A rentabilidade ponderada das posições coincide com a do cliente em cada período.
   ---------------------------------------------------------------------------------------------- */

/** Sensibilidade ao mercado, ruído próprio e faixa de resultado desde a aplicação, por classe. */
const CLASS_BEHAVIOR: Record<
  AssetClassId,
  { beta: number; noise: number; gain: [number, number]; max: number; dailyBeta: number; dailyNoise: number }
> = {
  'renda-fixa': { beta: 1, noise: 0.01, gain: [0.04, 0.34], max: 5, dailyBeta: 0.1, dailyNoise: 0.0009 },
  acoes: { beta: 1.1, noise: 0.08, gain: [-0.22, 0.62], max: 6, dailyBeta: 1.7, dailyNoise: 0.009 },
  fundos: { beta: 0.95, noise: 0.03, gain: [0.01, 0.31], max: 4, dailyBeta: 0.8, dailyNoise: 0.0025 },
  internacional: { beta: 1.05, noise: 0.05, gain: [0.04, 0.58], max: 3, dailyBeta: 0.45, dailyNoise: 0.0085 },
  alternativos: { beta: 0.7, noise: 0.03, gain: [-0.06, 0.42], max: 3, dailyBeta: 0.3, dailyNoise: 0.003 },
};
const PREVIOUS_DAY = days[days.length - 2];

/** Deslocamento s tal que Σ vₖ / (1 + rₖ + s) = alvo (função decrescente: bisseção). */
function solveShift(values: number[], raw: number[], target: number) {
  const f = (s: number) => values.reduce((sum, v, k) => sum + v / (1 + raw[k] + s), 0) - target;
  let lo = -Math.min(...raw.map((r) => 1 + r)) + 1e-9,
    hi = 10;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

{
  const summaryByPeriod = PERIODS.map((p) => [p, periodSummary(p.id)] as const);
  clientList.forEach((client, i) => {
    const rng = createRandom(7_331 + i * 7_919);
    const shuffle = <T,>(list: readonly T[]) =>
      list
        .map((item) => [rng.next(), item] as const)
        .sort((a, b) => a[0] - b[0])
        .map(([, item]) => item);
    // Instituições principais do cliente: 2 a 4 entre as corretoras e bancos.
    const brokers = shuffle(BROKERS).slice(0, Math.min(4, 2 + (rng.next() < 0.45 ? 1 : 0) + (client.total > 5e6 ? 1 : 0)));
    const portfolioId = 'car-' + client.id.slice(4);
    const own: Position[] = [];

    for (const c of assetClasses) {
      const amount = client.allocation[c.id];
      if (amount <= 0) continue;
      const behavior = CLASS_BEHAVIOR[c.id];
      const candidates = shuffle(
        assets.filter(
          (a) =>
            a.classId === c.id &&
            (a.minClientTotal ?? 0) <= client.total &&
            (a.institutions.some((x) => brokers.includes(x)) || a.institutions.every((x) => !BROKERS.includes(x))),
        ),
      );
      const count = Math.max(
        1,
        Math.min(candidates.length, behavior.max, Math.round(amount / Math.max(client.total * 0.045, 160_000))),
      );
      const chosen = candidates.slice(0, count);
      const weights = chosen.map(() => 0.3 + Math.pow(rng.next(), 1.4));
      const weightSum = weights.reduce((sum, w) => sum + w, 0);
      const values = roundPreservingSum(
        weights.map((w) => (w / weightSum) * amount),
        amount,
      );
      chosen.forEach((asset, k) => {
        const allowed = asset.institutions.filter((x) => brokers.includes(x));
        const institutionId = allowed.length ? allowed[Math.floor(rng.next() * allowed.length)] : asset.institutions[0];
        const value = values[k];
        const gain = behavior.gain[0] + (behavior.gain[1] - behavior.gain[0]) * rng.next();
        const invested = Math.round(value / (1 + gain));
        const decimals = asset.quantityDecimals ?? 0;
        const quantity = asset.price
          ? Math.max(1, Math.round((value / asset.price) * 10 ** decimals) / 10 ** decimals)
          : undefined;
        const updatedAt =
          asset.source === 'Documento enviado'
            ? '2026-11-28T10:00'
            : asset.source === 'Extrato da instituição'
              ? (client.updatedAt < '2026-12-17T18:30' ? client.updatedAt : '2026-12-17T18:30')
              : client.updatedAt;
        own.push({
          id: `${portfolioId}-${asset.id}`,
          portfolioId,
          clientId: client.id,
          assetId: asset.id,
          classId: c.id,
          institutionId,
          value,
          invested,
          quantity,
          averagePrice: quantity ? Math.round((invested / quantity) * 100) / 100 : undefined,
          source: asset.source,
          updatedAt,
          returns: {} as Record<PeriodId, number>,
        });
      });
    }

    // Rentabilidade por posição: carteira mantida no período (sem movimentações). Os valores
    // iniciais das posições, v / (1 + r), somam exatamente o valor inicial do cliente,
    // total / (1 + R): a atribuição de performance reconcilia com a rentabilidade do cliente.
    for (const [period, summary] of summaryByPeriod) {
      const scale = Math.sqrt(period.months / 12);
      const raw = own.map((p) => {
        const b = CLASS_BEHAVIOR[p.classId];
        return summary.return * b.beta + b.noise * scale * rng.normal();
      });
      const shift = solveShift(
        own.map((p) => p.value),
        raw,
        client.total / (1 + client.returns[period.id]),
      );
      own.forEach((p, k) => (p.returns[period.id] = raw[k] + shift));
    }

    // Duplicidades: posições negociadas na B3 que também chegam pelo Open Finance da instituição.
    const eligible = shuffle(own.filter((p) => p.source === 'B3' && BROKERS.includes(p.institutionId)));
    eligible.slice(0, 1 + (i % 3)).forEach((p) => {
      const b = CLASS_BEHAVIOR[p.classId];
      p.duplicate = {
        source: 'Open Finance',
        value: Math.round(p.value / (1 + returns[returns.length - 1] * b.dailyBeta + b.dailyNoise * rng.normal())),
        quantity: p.quantity,
        date: PREVIOUS_DAY,
      };
    });

    client.institutionIds = institutions.map((x) => x.id).filter((x) => own.some((p) => p.institutionId === x));
    positionList.push(...own);
  });
}

export const clients: readonly Client[] = clientList;
export const portfolios: readonly Portfolio[] = portfolioList;
export const positions: readonly Position[] = positionList;

/** Valor consolidado por classe, derivado das posições. */
export function allocationTotals() {
  return assetClasses.map((c) => ({
    ...c,
    value: positions.filter((p) => p.classId === c.id).reduce((s, p) => s + p.value, 0),
  }));
}

/* ------------------------------------------------------------------------------------------------
   Consultas usadas pela interface
   ---------------------------------------------------------------------------------------------- */

const clientIndex = new Map(clientList.map((c) => [c.id, c]));
const assetIndex = new Map(assets.map((a) => [a.id, a]));
const institutionIndex = new Map(institutions.map((x) => [x.id, x]));
const positionsIndex = new Map<string, Position[]>();
for (const p of positionList) {
  const list = positionsIndex.get(p.clientId) ?? [];
  list.push(p);
  positionsIndex.set(p.clientId, list);
}

export const clientById = (id: string) => clientIndex.get(id)!;
export const assetById = (id: string) => assetIndex.get(id)!;
export const institutionById = (id: InstitutionId) => institutionIndex.get(id)!;
export const clientPositions = (clientId: string): readonly Position[] => positionsIndex.get(clientId) ?? [];
export const groupOf = (institutionId: InstitutionId) => institutionIndex.get(institutionId)!.group;

/** Distribuição do patrimônio de um cliente por grupo de instituições. */
export function institutionBreakdown(clientId: string) {
  const own = clientPositions(clientId);
  return institutionGroups
    .map((g) => ({ ...g, value: own.filter((p) => groupOf(p.institutionId) === g.id).reduce((s, p) => s + p.value, 0) }))
    .filter((g) => g.value > 0);
}

/** Distribuição do patrimônio de um cliente por classe. */
export function classBreakdown(clientId: string) {
  const client = clientById(clientId);
  return assetClasses.map((c) => ({ ...c, value: client.allocation[c.id] })).filter((c) => c.value > 0);
}

export const SOURCES: readonly Source[] = ['B3', 'Open Finance', 'Extrato da instituição', 'Documento enviado'];

/** Como a carteira de um cliente foi consolidada a partir dos registros recebidos. */
export function reconciliation(clientId: string) {
  const own = clientPositions(clientId);
  const duplicates = own.filter((p) => p.duplicate);
  const sources = SOURCES.map((source) => ({
    source,
    records:
      own.filter((p) => p.source === source).length +
      (source === 'Open Finance' ? duplicates.length : 0),
  })).filter((s) => s.records > 0);
  return {
    records: own.length + duplicates.length,
    sources,
    positions: own.length,
    duplicates: duplicates.length,
    total: own.reduce((s, p) => s + p.value, 0),
    example: duplicates[0],
  };
}

/** Índice, em `history`, do início da janela de cada período. */
export const periodStartIndex = (period: PeriodId) => history.length - periodSummary(period).points.length;

const pathCache = new Map<string, Float64Array>();
/**
 * Choque diário comum a cada classe (juros, crédito, câmbio…): sem ele, ao somar muitas posições o
 * ruído individual se diversificaria e todas as classes pareceriam movidas só pelo mercado.
 */
const classFactor = new Map<AssetClassId, Float64Array>();
function classShock(id: AssetClassId) {
  let series = classFactor.get(id);
  if (!series) {
    const rng = createRandom(424_242 + assetClasses.findIndex((c) => c.id === id) * 7_919);
    series = Float64Array.from({ length: history.length }, () => rng.normal());
    classFactor.set(id, series);
  }
  return series;
}
/**
 * Trajetória diária de uma posição nos 24 meses da série (alinhada a `history`). Os valores nos
 * inícios das janelas de 1M a 24M são v / (1 + r) de cada período, e o último é o valor atual: todas
 * as janelas são recortes da mesma trajetória, e a soma das posições reproduz a do cliente.
 */
export function positionPath(position: Position): Float64Array {
  const cached = pathCache.get(position.id);
  if (cached) return cached;
  const behavior = CLASS_BEHAVIOR[position.classId];
  let seed = 0;
  for (const ch of position.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rng = createRandom(seed);
  const n = history.length;
  const common = classShock(position.classId);
  const shape = Array.from({ length: n }, (_, t) =>
    t === 0 ? 0 : returns[t] * behavior.dailyBeta + behavior.dailyNoise * (0.8 * common[t] + 0.6 * rng.normal()),
  );
  // Âncoras: início de cada janela (da mais longa para a mais curta) e a data-base.
  const anchors = [...PERIODS]
    .reverse()
    .map((p) => [periodStartIndex(p.id), position.value / (1 + position.returns[p.id])] as const);
  anchors.push([n - 1, position.value]);
  const path = new Float64Array(n);
  path[anchors[0][0]] = anchors[0][1];
  // Antes da janela de 24M (não ocorre, mas mantém a trajetória completa).
  for (let t = anchors[0][0] - 1; t >= 0; t--) path[t] = path[t + 1] / (1 + shape[t + 1]);
  for (let a = 0; a < anchors.length - 1; a++) {
    const [from, start] = anchors[a];
    const [to, end] = anchors[a + 1];
    if (to <= from) continue;
    let growth = 1;
    for (let t = from + 1; t <= to; t++) growth *= 1 + shape[t];
    const k = Math.pow(end / start / growth, 1 / (to - from));
    for (let t = from + 1; t <= to; t++) path[t] = path[t - 1] * (1 + shape[t]) * k;
    path[to] = end;
  }
  pathCache.set(position.id, path);
  return path;
}

/** Evolução de uma posição no período (recorte da trajetória de 24 meses). */
export function positionSeries(position: Position, period: PeriodId): readonly HistoryPoint[] {
  const path = positionPath(position);
  const from = periodStartIndex(period);
  return history.slice(from).map((p, j) => ({ date: p.date, value: path[from + j] }));
}

/** Rentabilidade de um conjunto de posições mantidas no período: Σ v / Σ v/(1+r) − 1. */
export function holdingReturn(list: readonly Position[], period: PeriodId) {
  const end = list.reduce((s, p) => s + p.value, 0);
  const start = list.reduce((s, p) => s + p.value / (1 + p.returns[period]), 0);
  return start ? end / start - 1 : 0;
}

/** Carteira de referência ilustrativa por perfil (percentuais por classe). */
export const referenceMix: Record<Profile, Record<AssetClassId, number>> = Object.fromEntries(
  (Object.keys(PROFILE_MIX) as Profile[]).map((profile) => [
    profile,
    Object.fromEntries(assetClasses.map((c, j) => [c.id, PROFILE_MIX[profile][j]])),
  ]),
) as Record<Profile, Record<AssetClassId, number>>;

/** Sensibilidade diária ao mercado de cada classe (usada nas séries de risco). */
export const classDailyBeta = (id: AssetClassId) => CLASS_BEHAVIOR[id].dailyBeta;
export { roundPreservingSum, BROKERS };
