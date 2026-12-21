/**
 * Fluxo de caixa: movimentações financeiras dos clientes além dos investimentos.
 *
 * - Receitas e despesas são geradas de forma determinística por cliente (semente própria).
 * - Aportes e resgates NÃO são independentes: são a distribuição, entre os clientes, das
 *   movimentações consolidadas do escritório (`movements` em data.ts). A soma dos aportes menos
 *   resgates de todos os clientes nos últimos 12 meses é exatamente a captação líquida da Visão geral.
 * - Transferências entre contas do próprio cliente não são receitas nem despesas; resgates não são
 *   renda nova.
 */
import {
  BROKERS,
  REFERENCE_DATE,
  clientById,
  clientPositions,
  clients,
  institutionById,
  monthsBefore,
  movements,
  roundPreservingSum,
  type InstitutionId,
} from './data';
import { createRandom } from './random';

export type TxType = 'receita' | 'despesa' | 'transferencia' | 'aporte' | 'resgate';
export const TX_TYPES: readonly { id: TxType; label: string }[] = [
  { id: 'receita', label: 'Receita' },
  { id: 'despesa', label: 'Despesa' },
  { id: 'transferencia', label: 'Transferência interna' },
  { id: 'aporte', label: 'Aporte' },
  { id: 'resgate', label: 'Resgate' },
];
export const typeLabel = (t: TxType) => TX_TYPES.find((x) => x.id === t)!.label;

export const EXPENSE_CATEGORIES: readonly { id: string; color: string; weight: number }[] = [
  { id: 'Moradia', color: '#0f3d2e', weight: 0.25 },
  { id: 'Alimentação', color: '#2f9e44', weight: 0.14 },
  { id: 'Educação', color: '#1f6f78', weight: 0.1 },
  { id: 'Saúde', color: '#5b9aa0', weight: 0.09 },
  { id: 'Transporte', color: '#8fcf7e', weight: 0.08 },
  { id: 'Lazer', color: '#c08a2b', weight: 0.1 },
  { id: 'Impostos', color: '#8b6fb5', weight: 0.15 },
  { id: 'Outros', color: '#a8b0aa', weight: 0.09 },
];
export const INCOME_CATEGORIES = ['Salário e pró-labore', 'Rendimentos', 'Aluguéis', 'Outras receitas'] as const;
export const TRANSFER_CATEGORY = 'Transferência entre contas';
export const INVESTMENT_CATEGORY = 'Investimentos';
export const categoriesFor = (type: TxType): readonly string[] =>
  type === 'despesa'
    ? EXPENSE_CATEGORIES.map((c) => c.id)
    : type === 'receita'
      ? INCOME_CATEGORIES
      : type === 'transferencia'
        ? [TRANSFER_CATEGORY]
        : [INVESTMENT_CATEGORY];

export type Recurrence = 'Única' | 'Mensal' | 'Anual';
export type Transaction = {
  id: string;
  clientId: string;
  date: string;
  description: string;
  category: string;
  institutionId: InstitutionId;
  type: TxType;
  /** Valor positivo em reais (o sinal decorre do tipo). */
  amount: number;
  recurrence: Recurrence;
  manual?: boolean;
};

/** Meses cobertos pela demonstração (jan/2025 a dez/2026; dezembro de 2026 até a data-base). */
export const MONTHS: readonly string[] = Array.from({ length: 24 }, (_, i) => {
  const y = 2025 + Math.floor(i / 12);
  return `${y}-${String((i % 12) + 1).padStart(2, '0')}`;
});
export const FIRST_DATE = '2025-01-01';

export const CASHFLOW_PERIODS: readonly { id: string; months: number; label: string }[] = [
  { id: '3M', months: 3, label: '3 meses' },
  { id: '6M', months: 6, label: '6 meses' },
  { id: '12M', months: 12, label: '12 meses' },
  { id: '24M', months: 24, label: '24 meses' },
];
export const periodMonths = (months: number) => MONTHS.slice(MONTHS.length - months);

/* ------------------------------------------------------------------------------------------------
   Aportes e resgates: distribuição das movimentações do escritório entre os clientes
   ---------------------------------------------------------------------------------------------- */

const flowsByClient = new Map<string, Transaction[]>();
{
  const rng = createRandom(60_606);
  const pick = (count: number) => {
    // Sorteio ponderado pelo patrimônio, sem reposição.
    const chosen: number[] = [];
    while (chosen.length < count) {
      const available = clients.map((c, i) => (chosen.includes(i) ? 0 : Math.sqrt(c.total)));
      let u = rng.next() * available.reduce((s, w) => s + w, 0);
      const index = available.findIndex((w) => (u -= w) <= 0);
      chosen.push(index < 0 ? available.findIndex((w) => w > 0) : index);
    }
    return chosen;
  };
  let n = 0;
  for (const m of movements) {
    for (const [type, amount] of [
      ['aporte', m.deposits],
      ['resgate', m.withdrawals],
    ] as const) {
      const chosen = pick(type === 'aporte' ? 4 : 3);
      const weights = chosen.map((i) => Math.sqrt(clients[i].total) * (0.5 + rng.next()));
      const sum = weights.reduce((s, w) => s + w, 0);
      const parts = roundPreservingSum(
        weights.map((w) => ((w / sum) * amount) / 1000),
        amount / 1000,
      ).map((x) => x * 1000);
      chosen.forEach((i, k) => {
        if (!parts[k]) return;
        const client = clients[i];
        const broker = client.institutionIds.find((x) => BROKERS.includes(x)) ?? 'xp';
        const list = flowsByClient.get(client.id) ?? [];
        list.push({
          id: `${client.id}-mov-${++n}`,
          clientId: client.id,
          date: m.date,
          description: type === 'aporte' ? 'Aporte na carteira de investimentos' : 'Resgate da carteira de investimentos',
          category: INVESTMENT_CATEGORY,
          institutionId: broker,
          type,
          amount: parts[k],
          recurrence: 'Única',
        });
        flowsByClient.set(client.id, list);
      });
    }
  }
}
/** Aportes e resgates de um cliente (todas as datas da série). */
export const clientInvestmentFlows = (clientId: string): readonly Transaction[] => flowsByClient.get(clientId) ?? [];

/* ------------------------------------------------------------------------------------------------
   Receitas, despesas e transferências
   ---------------------------------------------------------------------------------------------- */

const DESCRIPTIONS: Record<string, readonly string[]> = {
  Moradia: ['Condomínio', 'Energia elétrica', 'Manutenção residencial', 'Internet e telefonia', 'Serviços domésticos'],
  Alimentação: ['Supermercado', 'Restaurantes', 'Hortifruti e padaria', 'Delivery'],
  Educação: ['Mensalidade escolar', 'Curso de idiomas', 'Material didático', 'Pós-graduação'],
  Saúde: ['Plano de saúde', 'Farmácia', 'Consultas e exames', 'Academia'],
  Transporte: ['Combustível', 'Aplicativos de transporte', 'Estacionamento', 'Seguro do veículo'],
  Lazer: ['Viagem', 'Cinema e eventos', 'Clube', 'Assinaturas de streaming'],
  Impostos: ['IPTU', 'IPVA', 'Imposto de renda — complemento', 'Contribuições e taxas'],
  Outros: ['Presentes', 'Doações', 'Serviços diversos', 'Tarifas bancárias'],
};

const txCache = new Map<string, Transaction[]>();
/** Movimentações simuladas de um cliente (jan/2025 a 18/12/2026), em ordem cronológica. */
export function baseTransactions(clientId: string): readonly Transaction[] {
  const cached = txCache.get(clientId);
  if (cached) return cached;
  const client = clientById(clientId);
  const index = clients.indexOf(client);
  const rng = createRandom(50_000 + index * 131);
  const banks = client.institutionIds.filter((x) => BROKERS.includes(x));
  const main = banks[0] ?? 'itau';
  const second = banks[1] ?? main;
  const hasRealEstate = clientPositions(clientId).some((p) => p.assetId.startsWith('imovel'));
  const income = Math.round(Math.min(260_000, Math.max(18_000, client.total * 0.0085 * (0.75 + 0.5 * rng.next()))) / 100) * 100;
  const spending = 0.55 + 0.25 * rng.next();
  const shares = EXPENSE_CATEGORIES.map((c) => c.weight * (0.75 + 0.5 * rng.next()));
  const shareSum = shares.reduce((s, x) => s + x, 0);
  const list: Transaction[] = [];
  let n = 0;
  const add = (tx: Omit<Transaction, 'id' | 'clientId'>) => {
    if (tx.date > REFERENCE_DATE || tx.amount <= 0) return;
    list.push({ ...tx, id: `${clientId}-tx-${++n}`, clientId });
  };
  const money = (v: number) => Math.round(v * 100) / 100;

  MONTHS.forEach((month, m) => {
    const day = (d: number) => `${month}-${String(d).padStart(2, '0')}`;
    const raise = month >= '2026-01' ? 1.06 : 1;
    const salary = income * (hasRealEstate ? 0.66 : 0.78) * raise;
    add({ date: day(5), description: 'Salário e pró-labore', category: 'Salário e pró-labore', institutionId: main, type: 'receita', amount: money(salary), recurrence: 'Mensal' });
    add({ date: day(15), description: 'Dividendos e juros recebidos', category: 'Rendimentos', institutionId: second, type: 'receita', amount: money(income * 0.12 * (0.6 + 0.8 * rng.next())), recurrence: 'Mensal' });
    if (hasRealEstate) add({ date: day(10), description: 'Aluguel recebido', category: 'Aluguéis', institutionId: main, type: 'receita', amount: money(income * 0.12 * raise), recurrence: 'Mensal' });
    if (month.endsWith('-12')) add({ date: day(18), description: '13º salário e bonificação', category: 'Outras receitas', institutionId: main, type: 'receita', amount: money(salary * 0.9), recurrence: 'Anual' });

    const base = income * spending * (month >= '2026-01' ? 1.045 : 1);
    EXPENSE_CATEGORIES.forEach((c, j) => {
      let amount = (base * shares[j]) / shareSum;
      if (c.id === 'Impostos') amount *= month.endsWith('-01') ? 2.6 : month.endsWith('-04') ? 2.2 : 0.55;
      if (c.id === 'Lazer' && (month.endsWith('-07') || month.endsWith('-12'))) amount *= 1.9;
      if (c.id === 'Educação' && month.endsWith('-02')) amount *= 1.5;
      const count = 1 + Math.floor(rng.next() * 3);
      const options = DESCRIPTIONS[c.id];
      const parts = Array.from({ length: count }, () => 0.5 + rng.next());
      const sum = parts.reduce((s, x) => s + x, 0);
      parts.forEach((p, k) => {
        const description =
          c.id === 'Impostos'
            ? month.endsWith('-01')
              ? k % 2 ? 'IPVA' : 'IPTU'
              : month.endsWith('-04')
                ? 'Imposto de renda — complemento'
                : 'Contribuições e taxas'
            : options[(m + k * 2 + j) % options.length];
        add({
          date: day(3 + Math.floor(((k + 1) / (count + 1)) * 24)),
          description,
          category: c.id,
          institutionId: k % 2 ? second : main,
          type: 'despesa',
          amount: money(((amount * p) / sum) * (0.88 + 0.24 * rng.next())),
          recurrence: ['Moradia', 'Educação', 'Saúde'].includes(c.id) && k === 0 ? 'Mensal' : 'Única',
        });
      });
    });
    if (second !== main)
      add({ date: day(6), description: `Transferência para ${institutionById(second).name}`, category: TRANSFER_CATEGORY, institutionId: main, type: 'transferencia', amount: money(income * (0.2 + 0.2 * rng.next())), recurrence: 'Mensal' });
  });
  for (const f of clientInvestmentFlows(clientId)) if (f.date >= FIRST_DATE) list.push(f);
  list.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  txCache.set(clientId, list);
  return list;
}

/** Aplica categorias editadas e movimentações adicionadas manualmente na demonstração. */
export function effectiveTransactions(
  clientId: string,
  edits: Record<string, string>,
  added: readonly Transaction[],
): Transaction[] {
  return [
    ...baseTransactions(clientId).map((t) => (edits[t.id] ? { ...t, category: edits[t.id] } : t)),
    ...added.filter((t) => t.clientId === clientId).map((t) => (edits[t.id] ? { ...t, category: edits[t.id] } : t)),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

/* ------------------------------------------------------------------------------------------------
   Agregações
   ---------------------------------------------------------------------------------------------- */

export type MonthSummary = {
  month: string;
  income: number;
  expenses: number;
  balance: number;
  contributions: number;
  redemptions: number;
};

export function monthlySummary(list: readonly Transaction[], months: readonly string[]): MonthSummary[] {
  return months.map((month) => {
    const inMonth = list.filter((t) => t.date.startsWith(month));
    const sum = (type: TxType) => inMonth.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);
    const income = sum('receita');
    const expenses = sum('despesa');
    return { month, income, expenses, balance: income - expenses, contributions: sum('aporte'), redemptions: sum('resgate') };
  });
}

export function summarize(list: readonly Transaction[], months: readonly string[]) {
  const rows = monthlySummary(list, months);
  const income = rows.reduce((s, r) => s + r.income, 0);
  const expenses = rows.reduce((s, r) => s + r.expenses, 0);
  const contributions = rows.reduce((s, r) => s + r.contributions, 0);
  const redemptions = rows.reduce((s, r) => s + r.redemptions, 0);
  return {
    rows,
    income,
    expenses,
    balance: income - expenses,
    savingsRate: income ? (income - expenses) / income : 0,
    contributions,
    redemptions,
    netInvested: contributions - redemptions,
  };
}

export function expenseBreakdown(list: readonly Transaction[], months: readonly string[]) {
  const inRange = list.filter((t) => t.type === 'despesa' && months.includes(t.date.slice(0, 7)));
  const total = inRange.reduce((s, t) => s + t.amount, 0);
  const known = EXPENSE_CATEGORIES.map((c) => c.id);
  const rows = EXPENSE_CATEGORIES.map((c) => ({
    id: c.id,
    name: c.id,
    color: c.color,
    value: inRange.filter((t) => t.category === c.id || (c.id === 'Outros' && !known.includes(t.category))).reduce((s, t) => s + t.amount, 0),
  })).filter((r) => r.value > 0);
  return { rows, total };
}

/** Médias mensais dos últimos 12 meses completos (base das projeções). */
export function projectionBase(list: readonly Transaction[]) {
  const months = MONTHS.slice(MONTHS.length - 13, MONTHS.length - 1);
  const s = summarize(list, months);
  return { income: Math.round(s.income / 12 / 100) * 100, expenses: Math.round(s.expenses / 12 / 100) * 100 };
}

/* ------------------------------------------------------------------------------------------------
   Projeções
   ---------------------------------------------------------------------------------------------- */

export type ProjectionInput = {
  initial: number;
  income: number;
  expenses: number;
  /** Taxas anuais (fração). */
  incomeGrowth: number;
  inflation: number;
  rate: number;
  years: number;
};
export type Projection = {
  points: { month: number; value: number }[];
  contributions: number;
  result: number;
  final: number;
  real: number;
  depletedAt: number | null;
};

/** Taxa mensal equivalente a uma taxa anual: (1 + a)^(1/12) − 1. */
export const monthlyRate = (annual: number) => Math.pow(1 + annual, 1 / 12) - 1;

/**
 * Evolução mensal: P(m+1) = P(m)·(1 + i) + (receita(m) − despesa(m)), com receitas crescendo pela
 * taxa informada e despesas pela inflação (taxas mensais equivalentes). Saldos negativos consomem
 * patrimônio; se ele se esgota, a projeção para em zero.
 */
export function project(input: ProjectionInput): Projection {
  const i = monthlyRate(input.rate);
  const g = monthlyRate(input.incomeGrowth);
  const inf = monthlyRate(input.inflation);
  const months = input.years * 12;
  let value = input.initial;
  let contributions = 0;
  let depletedAt: number | null = null;
  const points = [{ month: 0, value }];
  for (let m = 0; m < months; m++) {
    const flow = input.income * Math.pow(1 + g, m) - input.expenses * Math.pow(1 + inf, m);
    let next = value * (1 + i) + flow;
    let applied = flow;
    if (next <= 1e-6 && flow < 0) {
      applied = -value * (1 + i);
      next = 0;
      depletedAt ??= m + 1;
    }
    contributions += applied;
    value = next;
    points.push({ month: m + 1, value });
  }
  return {
    points,
    contributions,
    result: value - input.initial - contributions,
    final: value,
    real: value / Math.pow(1 + input.inflation, input.years),
    depletedAt,
  };
}

/** Datas dos 12 meses que terminam na data-base (mesma janela da captação líquida). */
export const last12Window = () => monthsBefore(REFERENCE_DATE, 12);
