/**
 * Análises: séries, indicadores de risco, alocação e atribuição de performance.
 *
 * Tudo deriva da camada central (`data.ts`):
 * - Escritório: retornos diários (cotas) da série consolidada — a mesma da Visão geral.
 * - Cliente: soma das trajetórias diárias das suas posições (carteira mantida, sem movimentações).
 *   A rentabilidade acumulada em cada janela coincide com a do cliente na Visão geral.
 * - Referências de mercado (CDI, Ibovespa, IPCA, S&P 500 em reais): séries ilustrativas
 *   determinísticas, geradas uma única vez na carga do módulo.
 */
import {
  PERIODS,
  TOTAL,
  assetById,
  assetClasses,
  clientById,
  clientPositions,
  classDailyBeta,
  history,
  holdingReturn,
  institutionById,
  institutions,
  periodStartIndex,
  periodSummary,
  positionPath,
  positions,
  referenceMix,
  returns,
  clients,
  type AssetClassId,
  type PeriodId,
  type Position,
} from './data';
import { createRandom } from './random';

/** Pregões anteriores ao início da série, usados apenas para o aquecimento de janelas móveis. */
export const WARMUP = 25;
const N = history.length;
const LENGTH = WARMUP + N;
const rng = createRandom(31_415);
const warmMarket = Array.from({ length: WARMUP }, () => 0.00025 + 0.0036 * rng.normal());
const marketExt = [...warmMarket, ...returns.map((r, i) => (i === 0 ? 0.00025 : r))];
const dateAt = (e: number) => history[Math.max(0, e - WARMUP)].date;

/* ------------------------------------------------------------------------------------------------
   Referências de mercado (ilustrativas)
   ---------------------------------------------------------------------------------------------- */

export type BenchmarkId = 'cdi' | 'ibov' | 'ipca' | 'sp500';
export const BENCHMARKS: readonly { id: BenchmarkId; name: string; color: string }[] = [
  { id: 'cdi', name: 'CDI', color: '#1f6f78' },
  { id: 'ibov', name: 'Ibovespa', color: '#c08a2b' },
  { id: 'ipca', name: 'IPCA', color: '#8b6fb5' },
  { id: 'sp500', name: 'S&P 500 (R$)', color: '#5b7fa6' },
];

/** Taxa DI anual vigente a partir de cada data (trajetória ilustrativa de cortes em 2026). */
const CDI_RATES: readonly [string, number][] = [
  ['2000-01-01', 0.1225],
  ['2025-01-01', 0.1325],
  ['2025-06-01', 0.1425],
  ['2026-01-01', 0.135],
  ['2026-03-01', 0.1225],
  ['2026-06-01', 0.1125],
  ['2026-09-01', 0.105],
];
const cdiRate = (date: string) => CDI_RATES.reduce((rate, [from, r]) => (date >= from ? r : rate), CDI_RATES[0][1]);

/** IPCA mensal ilustrativo (fração). */
const IPCA_MONTHLY: Record<string, number> = {
  '2024-11': 0.0039, '2024-12': 0.0052,
  '2025-01': 0.0016, '2025-02': 0.0131, '2025-03': 0.0056, '2025-04': 0.0043, '2025-05': 0.0026, '2025-06': 0.0024,
  '2025-07': 0.0026, '2025-08': -0.0011, '2025-09': 0.0048, '2025-10': 0.0009, '2025-11': 0.0018, '2025-12': 0.0033,
  '2026-01': 0.0033, '2026-02': 0.0062, '2026-03': 0.004, '2026-04': 0.0038, '2026-05': 0.003, '2026-06': 0.0022,
  '2026-07': 0.0025, '2026-08': 0.001, '2026-09': 0.0035, '2026-10': 0.0028, '2026-11': 0.003, '2026-12': 0.004,
};

function normalizeBlocks(daily: number[], targets: [number, number]) {
  const split = WARMUP + periodStartIndex('12M');
  const blocks: [number, number, number][] = [
    [WARMUP + 1, split, targets[0]],
    [split + 1, LENGTH - 1, targets[1]],
  ];
  for (const [from, to, target] of blocks) {
    let growth = 1;
    for (let e = from; e <= to; e++) growth *= 1 + daily[e];
    const k = Math.pow((1 + target) / growth, 1 / (to - from + 1));
    for (let e = from; e <= to; e++) daily[e] = (1 + daily[e]) * k - 1;
  }
  return daily;
}

const benchmarkDaily: Record<BenchmarkId, Float64Array> = (() => {
  const brng = createRandom(27_182);
  const cdi = Array.from({ length: LENGTH }, (_, e) => Math.pow(1 + cdiRate(dateAt(e)), 1 / 252) - 1);
  const ibov = normalizeBlocks(
    marketExt.map((m) => 1.6 * (m - 0.00028) + 0.0004 + 0.0065 * brng.normal()),
    [0.098, 0.126],
  );
  const sp500 = normalizeBlocks(
    marketExt.map((m) => 0.3 * (m - 0.00028) + 0.0005 + 0.0095 * brng.normal()),
    [0.195, 0.112],
  );
  const ipca = Array.from({ length: LENGTH }, (_, e) => Math.pow(1 + (IPCA_MONTHLY[dateAt(e).slice(0, 7)] ?? 0.003), 1 / 21) - 1);
  return {
    cdi: Float64Array.from(cdi),
    ibov: Float64Array.from(ibov),
    ipca: Float64Array.from(ipca),
    sp500: Float64Array.from(sp500),
  };
})();

/* ------------------------------------------------------------------------------------------------
   Séries por sujeito (escritório ou cliente)
   ---------------------------------------------------------------------------------------------- */

export type SubjectId = 'office' | string;
export const OFFICE: SubjectId = 'office';

const subjectCache = new Map<string, Float64Array>();
/** Retornos diários estendidos (aquecimento + série) do escritório ou de um cliente. */
export function subjectDaily(subject: SubjectId): Float64Array {
  const cached = subjectCache.get(subject);
  if (cached) return cached;
  let daily: Float64Array;
  if (subject === OFFICE) {
    daily = Float64Array.from(marketExt);
  } else {
    const client = clientById(subject);
    const own = clientPositions(subject);
    const path = new Float64Array(N);
    for (const p of own) {
      const pp = positionPath(p);
      for (let t = 0; t < N; t++) path[t] += pp[t];
    }
    const beta = assetClasses.reduce((s, c) => s + (client.allocation[c.id] / client.total) * classDailyBeta(c.id), 0);
    const srng = createRandom(9_001 + Number(subject.slice(4)));
    daily = new Float64Array(LENGTH);
    for (let e = 0; e < WARMUP; e++) daily[e] = beta * warmMarket[e] + 0.0012 * srng.normal();
    daily[WARMUP] = beta * 0.00025;
    for (let t = 1; t < N; t++) daily[WARMUP + t] = path[t] / path[t - 1] - 1;
  }
  subjectCache.set(subject, daily);
  return daily;
}

/** Índices estendidos [início, fim] da janela do período. */
function windowOf(period: PeriodId) {
  return { s: WARMUP + periodStartIndex(period), e: LENGTH - 1 };
}

function cumulative(daily: ArrayLike<number>, s: number, e: number) {
  const out = new Array<number>(e - s + 1);
  let g = 1;
  out[0] = 0;
  for (let k = s + 1; k <= e; k++) {
    g *= 1 + daily[k];
    out[k - s] = g - 1;
  }
  return out;
}

const mean = (xs: ArrayLike<number>) => {
  let s = 0;
  for (let i = 0; i < xs.length; i++) s += xs[i];
  return s / xs.length;
};
function stdev(xs: ArrayLike<number>) {
  const m = mean(xs);
  let s = 0;
  for (let i = 0; i < xs.length; i++) s += (xs[i] - m) ** 2;
  return Math.sqrt(s / (xs.length - 1));
}
function covariance(a: ArrayLike<number>, b: ArrayLike<number>) {
  const ma = mean(a),
    mb = mean(b);
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - ma) * (b[i] - mb);
  return s / (a.length - 1);
}
export const correlationOf = (a: ArrayLike<number>, b: ArrayLike<number>) => covariance(a, b) / (stdev(a) * stdev(b));

export const subjectName = (subject: SubjectId) => (subject === OFFICE ? 'Carteira consolidada do escritório' : clientById(subject).name);
export const subjectTotal = (subject: SubjectId) => (subject === OFFICE ? TOTAL : clientById(subject).total);

/* ------------------------------------------------------------------------------------------------
   Rentabilidade
   ---------------------------------------------------------------------------------------------- */

export type Performance = {
  dates: string[];
  portfolio: number[];
  benchmarks: Record<BenchmarkId, number[]>;
  total: number;
  cdi: number;
  /** Retorno excedente ao CDI, em pontos percentuais. */
  excess: number;
  /** Resultado financeiro em reais no período. */
  result: number;
};

const perfCache = new Map<string, Performance>();
export function performance(subject: SubjectId, period: PeriodId): Performance {
  const key = subject + period;
  const cached = perfCache.get(key);
  if (cached) return cached;
  const { s, e } = windowOf(period);
  const daily = subjectDaily(subject);
  const portfolio = cumulative(daily, s, e);
  const benchmarks = Object.fromEntries(
    BENCHMARKS.map((b) => [b.id, cumulative(benchmarkDaily[b.id], s, e)]),
  ) as Record<BenchmarkId, number[]>;
  const total = portfolio[portfolio.length - 1];
  const cdi = benchmarks.cdi[benchmarks.cdi.length - 1];
  const value = subjectTotal(subject);
  const result = subject === OFFICE ? periodSummary(period).marketGain : value - value / (1 + total);
  const perf: Performance = {
    dates: history.slice(s - WARMUP).map((p) => p.date),
    portfolio,
    benchmarks,
    total,
    cdi,
    excess: (total - cdi) * 100,
    result,
  };
  perfCache.set(key, perf);
  return perf;
}

export type MonthlyRow = { year: number; months: (number | null)[]; ytd: number; cumulative: number; partial: number[] };
/** Rentabilidade mensal (composição geométrica dos retornos diários) desde o início da série. */
export function monthlyTable(subject: SubjectId): MonthlyRow[] {
  const daily = subjectDaily(subject);
  const byMonth = new Map<string, number>();
  for (let t = 1; t < N; t++) {
    const month = history[t].date.slice(0, 7);
    byMonth.set(month, (byMonth.get(month) ?? 1) * (1 + daily[WARMUP + t]));
  }
  const first = history[0].date.slice(0, 7);
  const last = history[N - 1].date.slice(0, 7);
  const rows: MonthlyRow[] = [];
  let since = 1;
  for (const year of [...new Set([...byMonth.keys()].map((m) => Number(m.slice(0, 4))))]) {
    let ytd = 1;
    const months = Array.from({ length: 12 }, (_, m) => {
      const key = `${year}-${String(m + 1).padStart(2, '0')}`;
      const g = byMonth.get(key);
      if (g === undefined) return null;
      ytd *= g;
      return g - 1;
    });
    since *= ytd;
    const partial = [first, last]
      .filter((k) => Number(k.slice(0, 4)) === year)
      .map((k) => Number(k.slice(5, 7)) - 1);
    rows.push({ year, months, ytd: ytd - 1, cumulative: since - 1, partial });
  }
  return rows;
}

/* ------------------------------------------------------------------------------------------------
   Risco
   ---------------------------------------------------------------------------------------------- */

export type Risk = {
  volatility: number;
  sharpe: number;
  beta: number;
  maxDrawdown: number;
  peak: number;
  trough: number;
  recovery: number | null;
  drawdown: number[];
  rollingVol: number[];
  benchmarkVol: Record<BenchmarkId, number[]>;
  annualReturn: number;
  annualCdi: number;
};

const riskCache = new Map<string, Risk>();
export function risk(subject: SubjectId, period: PeriodId): Risk {
  const key = subject + period;
  const cached = riskCache.get(key);
  if (cached) return cached;
  const { s, e } = windowOf(period);
  const daily = subjectDaily(subject);
  const r = daily.slice(s + 1, e + 1);
  const ibov = benchmarkDaily.ibov.slice(s + 1, e + 1);
  const n = r.length;
  const perf = performance(subject, period);
  const volatility = stdev(r) * Math.sqrt(252);
  const annualReturn = Math.pow(1 + perf.total, 252 / n) - 1;
  const annualCdi = Math.pow(1 + perf.cdi, 252 / n) - 1;
  const beta = covariance(r, ibov) / covariance(ibov, ibov);

  // Drawdown em relação ao máximo dentro da janela.
  const drawdown: number[] = [];
  let peakValue = 1,
    peakIndex = 0,
    maxDrawdown = 0,
    peak = 0,
    trough = 0;
  perf.portfolio.forEach((c, k) => {
    const v = 1 + c;
    if (v > peakValue) {
      peakValue = v;
      peakIndex = k;
    }
    const dd = v / peakValue - 1;
    drawdown.push(dd);
    if (dd < maxDrawdown) {
      maxDrawdown = dd;
      peak = peakIndex;
      trough = k;
    }
  });
  let recovery: number | null = null;
  const peakLevel = 1 + perf.portfolio[peak];
  for (let k = trough + 1; k < perf.portfolio.length; k++)
    if (1 + perf.portfolio[k] >= peakLevel) {
      recovery = k;
      break;
    }

  // Volatilidade móvel de 21 pregões (usa pregões anteriores à janela para os primeiros pontos).
  const rolling = (series: ArrayLike<number>) => {
    const out: number[] = [];
    for (let k = s; k <= e; k++) out.push(stdev(Array.prototype.slice.call(series, k - 20, k + 1)) * Math.sqrt(252));
    return out;
  };
  const result: Risk = {
    volatility,
    sharpe: (annualReturn - annualCdi) / volatility,
    beta,
    maxDrawdown,
    peak,
    trough,
    recovery,
    drawdown,
    rollingVol: rolling(daily),
    benchmarkVol: Object.fromEntries(BENCHMARKS.map((b) => [b.id, rolling(benchmarkDaily[b.id])])) as Record<
      BenchmarkId,
      number[]
    >,
    annualReturn,
    annualCdi,
  };
  riskCache.set(key, result);
  return result;
}

/* ------------------------------------------------------------------------------------------------
   Posições agregadas (por ativo) — cliente ou escritório
   ---------------------------------------------------------------------------------------------- */

export type Holding = {
  id: string;
  name: string;
  classId: AssetClassId;
  institution: string;
  value: number;
  members: readonly Position[];
};

const holdingsCache = new Map<string, Holding[]>();
export function holdings(subject: SubjectId): Holding[] {
  const cached = holdingsCache.get(subject);
  if (cached) return cached;
  let list: Holding[];
  if (subject === OFFICE) {
    const byAsset = new Map<string, Position[]>();
    for (const p of positions) byAsset.set(p.assetId, [...(byAsset.get(p.assetId) ?? []), p]);
    list = [...byAsset].map(([assetId, members]) => {
      const insts = new Set(members.map((m) => m.institutionId));
      return {
        id: assetId,
        name: assetById(assetId).name,
        classId: members[0].classId,
        institution: insts.size === 1 ? institutionById(members[0].institutionId).name : `${insts.size} instituições`,
        value: members.reduce((s, m) => s + m.value, 0),
        members,
      };
    });
  } else {
    list = clientPositions(subject).map((p) => ({
      id: p.id,
      name: assetById(p.assetId).name,
      classId: p.classId,
      institution: institutionById(p.institutionId).name,
      value: p.value,
      members: [p],
    }));
  }
  list.sort((a, b) => b.value - a.value);
  holdingsCache.set(subject, list);
  return list;
}

/* ------------------------------------------------------------------------------------------------
   Correlação
   ---------------------------------------------------------------------------------------------- */

export type CorrelationMode = 'class' | 'asset';
export function correlation(subject: SubjectId, period: PeriodId, mode: CorrelationMode) {
  const start = periodStartIndex(period);
  const groups =
    mode === 'class'
      ? assetClasses
          .map((c) => ({
            label: c.name,
            members: (subject === OFFICE ? positions : clientPositions(subject)).filter((p) => p.classId === c.id),
          }))
          .filter((g) => g.members.length)
      : holdings(subject)
          .slice(0, 6)
          .map((h) => ({ label: h.name, members: h.members }));
  const seriesReturns = groups.map((g) => {
    const path = new Float64Array(N - start);
    for (const p of g.members) {
      const pp = positionPath(p);
      for (let t = start; t < N; t++) path[t - start] += pp[t];
    }
    const out = new Float64Array(path.length - 1);
    for (let k = 1; k < path.length; k++) out[k - 1] = path[k] / path[k - 1] - 1;
    return out;
  });
  const matrix = seriesReturns.map((a, i) => seriesReturns.map((b, j) => (i === j ? 1 : correlationOf(a, b))));
  return { labels: groups.map((g) => g.label), matrix };
}

/* ------------------------------------------------------------------------------------------------
   Alocação × referência ilustrativa
   ---------------------------------------------------------------------------------------------- */

export function allocation(subject: SubjectId) {
  const total = subjectTotal(subject);
  const current = (id: AssetClassId) =>
    subject === OFFICE
      ? (TOTAL * assetClasses.find((c) => c.id === id)!.share) / 100
      : clientById(subject).allocation[id];
  // Escritório: referência ponderada pelo patrimônio e perfil de cada cliente.
  const reference = (id: AssetClassId) =>
    subject === OFFICE
      ? clients.reduce((s, c) => s + c.total * referenceMix[c.profile][id], 0) / TOTAL
      : referenceMix[clientById(subject).profile][id];
  const rows = assetClasses.map((c) => {
    const value = current(c.id);
    const actual = (value / total) * 100;
    const ref = reference(c.id);
    return { ...c, value, actual, reference: ref, diff: actual - ref };
  });
  const list = holdings(subject);
  const top = list[0];
  const institutionCount =
    subject === OFFICE
      ? institutions.filter((x) => positions.some((p) => p.institutionId === x.id)).length
      : clientById(subject).institutionIds.length;
  return {
    rows,
    classes: rows.filter((r) => r.value > 0).length,
    deviation: rows.reduce((s, r) => s + Math.abs(r.diff), 0) / 2,
    largest: { name: top.name, share: (top.value / total) * 100 },
    institutions: institutionCount,
    profile: subject === OFFICE ? null : clientById(subject).profile,
  };
}

/* ------------------------------------------------------------------------------------------------
   Atribuição de performance
   ----------------------------------------------------------------------------------------------
   Carteira mantida no período: cada item contribui com seu resultado financeiro dividido pelo
   patrimônio inicial da carteira. Assim, Σ contribuições = rentabilidade das posições, sem resíduo
   de encadeamento. No escritório, a rentabilidade por cotas (TWR) também reflete aportes e resgates
   ao longo do período: a diferença aparece explicitamente como "Movimentações e cotização".
   ---------------------------------------------------------------------------------------------- */

export type AttributionItem = {
  id: string;
  name: string;
  classId: AssetClassId;
  detail: string;
  start: number;
  end: number;
  weight: number;
  return: number;
  contribution: number;
  result: number;
};

export function attribution(subject: SubjectId, period: PeriodId) {
  const list = holdings(subject);
  const raw = list.map((h) => {
    const start = h.members.reduce((s, p) => s + p.value / (1 + p.returns[period]), 0);
    return { h, start, end: h.value };
  });
  const totalStart = raw.reduce((s, x) => s + x.start, 0);
  const assets: AttributionItem[] = raw.map(({ h, start, end }) => ({
    id: h.id,
    name: h.name,
    classId: h.classId,
    detail: h.institution,
    start,
    end,
    weight: start / totalStart,
    return: end / start - 1,
    contribution: (end - start) / totalStart,
    result: end - start,
  }));
  const classes: AttributionItem[] = assetClasses
    .map((c) => {
      const members = assets.filter((a) => a.classId === c.id);
      const start = members.reduce((s, a) => s + a.start, 0);
      const end = members.reduce((s, a) => s + a.end, 0);
      return {
        id: c.id,
        name: c.name,
        classId: c.id,
        detail: `${members.length} ${members.length === 1 ? 'ativo' : 'ativos'}`,
        start,
        end,
        weight: start / totalStart,
        return: start ? end / start - 1 : 0,
        contribution: (end - start) / totalStart,
        result: end - start,
      };
    })
    .filter((c) => c.start > 0);
  const positionsReturn = assets.reduce((s, a) => s + a.contribution, 0);
  const total = subject === OFFICE ? periodSummary(period).return : clientById(subject).returns[period];
  return {
    assets,
    classes,
    positionsReturn,
    total,
    /** Diferença entre a rentabilidade por cotas e a das posições (zero para clientes). */
    flows: subject === OFFICE ? total - positionsReturn : 0,
    result: raw.reduce((s, x) => s + x.end - x.start, 0),
  };
}

/** Rentabilidade das posições de um cliente no período (atalho usado nos testes). */
export const clientHoldingReturn = (clientId: string, period: PeriodId) => holdingReturn(clientPositions(clientId), period);
export const periodIds = PERIODS.map((p) => p.id);
