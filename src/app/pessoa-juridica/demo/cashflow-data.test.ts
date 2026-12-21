import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  MONTHS,
  baseTransactions,
  clientInvestmentFlows,
  effectiveTransactions,
  expenseBreakdown,
  monthlyRate,
  periodMonths,
  project,
  summarize,
} from './cashflow-data';
import { REFERENCE_DATE, TARGET_FLOW_12M, clients, monthsBefore, movements, periodSummary } from './data';
import { CASES, REPORT_DAYS, monitorStats, seriesChange } from './monitor-data';

describe('fluxo de caixa', () => {
  it('não usa aleatoriedade não determinística', () => {
    for (const file of ['cashflow-data.ts', 'monitor-data.ts', 'cashflow.tsx', 'monitor.tsx', 'analytics.tsx']) {
      expect(readFileSync(new URL('./' + file, import.meta.url), 'utf8')).not.toMatch(/Math\.random|Date\.now/);
    }
  });

  it('aportes e resgates dos clientes reconciliam com a captação do escritório', () => {
    const all = clients.flatMap((c) => clientInvestmentFlows(c.id));
    const deposits = all.filter((t) => t.type === 'aporte').reduce((s, t) => s + t.amount, 0);
    const withdrawals = all.filter((t) => t.type === 'resgate').reduce((s, t) => s + t.amount, 0);
    expect(deposits).toBe(movements.reduce((s, m) => s + m.deposits, 0));
    expect(withdrawals).toBe(movements.reduce((s, m) => s + m.withdrawals, 0));

    const start = monthsBefore(REFERENCE_DATE, 12);
    const net12 = all
      .filter((t) => t.date > start && t.date <= REFERENCE_DATE)
      .reduce((s, t) => s + (t.type === 'aporte' ? t.amount : -t.amount), 0);
    expect(net12).toBe(TARGET_FLOW_12M);
    expect(net12).toBe(periodSummary('12M').netFlow);
  });

  it('é determinístico e não passa da data-base', () => {
    const a = baseTransactions('cli-001');
    expect(a.length).toBeGreaterThan(200);
    expect(a.every((t) => t.date <= REFERENCE_DATE && t.amount > 0)).toBe(true);
    expect(baseTransactions('cli-001')).toBe(a);
    expect(new Set(a.map((t) => t.id)).size).toBe(a.length);
  });

  it('transferências, aportes e resgates não entram em receitas nem despesas', () => {
    const list = baseTransactions('cli-001');
    const months = periodMonths(12);
    const s = summarize(list, months);
    const inRange = list.filter((t) => months.includes(t.date.slice(0, 7)));
    const income = inRange.filter((t) => t.type === 'receita').reduce((x, t) => x + t.amount, 0);
    const expenses = inRange.filter((t) => t.type === 'despesa').reduce((x, t) => x + t.amount, 0);
    expect(s.income).toBeCloseTo(income, 6);
    expect(s.expenses).toBeCloseTo(expenses, 6);
    expect(s.balance).toBeCloseTo(income - expenses, 6);
    expect(s.savingsRate).toBeCloseTo((income - expenses) / income, 10);
    expect(s.rows.reduce((x, r) => x + r.balance, 0)).toBeCloseTo(s.balance, 6);
    expect(inRange.some((t) => t.type === 'transferencia')).toBe(true);
  });

  it('categorias de despesa somam o total e edições/adições refletem imediatamente', () => {
    const list = baseTransactions('cli-001');
    const months = periodMonths(6);
    const b = expenseBreakdown(list, months);
    expect(b.rows.reduce((s, r) => s + r.value, 0)).toBeCloseTo(b.total, 6);
    expect(b.total).toBeCloseTo(summarize(list, months).expenses, 6);

    const target = list.find((t) => t.type === 'despesa' && t.category === 'Lazer' && months.includes(t.date.slice(0, 7)))!;
    const edited = effectiveTransactions('cli-001', { [target.id]: 'Saúde' }, []);
    const after = expenseBreakdown(edited, months);
    const lazer = (x: typeof b) => x.rows.find((r) => r.id === 'Lazer')?.value ?? 0;
    const saude = (x: typeof b) => x.rows.find((r) => r.id === 'Saúde')?.value ?? 0;
    expect(lazer(after)).toBeCloseTo(lazer(b) - target.amount, 6);
    expect(saude(after)).toBeCloseTo(saude(b) + target.amount, 6);
    expect(after.total).toBeCloseTo(b.total, 6);

    const added = effectiveTransactions('cli-001', {}, [
      {
        id: 'cli-001-manual-1',
        clientId: 'cli-001',
        date: REFERENCE_DATE,
        description: 'Teste',
        category: 'Outras receitas',
        institutionId: 'xp',
        type: 'receita',
        amount: 1000,
        recurrence: 'Única',
        manual: true,
      },
    ]);
    expect(summarize(added, months).income).toBeCloseTo(summarize(list, months).income + 1000, 6);
  });

  it('meses cobrem jan/2025 a dez/2026', () => {
    expect(MONTHS).toHaveLength(24);
    expect(MONTHS[0]).toBe('2025-01');
    expect(MONTHS[23]).toBe('2026-12');
  });
});

describe('projeções', () => {
  it('converte taxas anuais em mensais equivalentes', () => {
    expect(Math.pow(1 + monthlyRate(0.1), 12) - 1).toBeCloseTo(0.1, 12);
    expect(monthlyRate(0)).toBe(0);
  });

  it('sem fluxo, o patrimônio cresce pela taxa composta e o real desconta a inflação', () => {
    const p = project({ initial: 1_000_000, income: 0, expenses: 0, incomeGrowth: 0, inflation: 0.04, rate: 0.1, years: 5 });
    expect(p.final).toBeCloseTo(1_000_000 * Math.pow(1.1, 5), 4);
    expect(p.real).toBeCloseTo(p.final / Math.pow(1.04, 5), 6);
    expect(p.contributions).toBe(0);
    expect(p.result).toBeCloseTo(p.final - 1_000_000, 6);
    expect(p.points).toHaveLength(61);
  });

  it('identidade: final = inicial + aportes + resultado, inclusive com fluxo negativo', () => {
    for (const [income, expenses] of [
      [50_000, 30_000],
      [20_000, 45_000],
    ]) {
      const p = project({ initial: 2_000_000, income, expenses, incomeGrowth: 0.05, inflation: 0.045, rate: 0.09, years: 10 });
      expect(p.final).toBeCloseTo(2_000_000 + p.contributions + p.result, 4);
    }
    const flat = project({ initial: 0, income: 10_000, expenses: 0, incomeGrowth: 0, inflation: 0, rate: 0, years: 1 });
    expect(flat.final).toBeCloseTo(120_000, 6);
  });

  it('patrimônio esgotado para em zero', () => {
    const p = project({ initial: 100_000, income: 0, expenses: 20_000, incomeGrowth: 0, inflation: 0, rate: 0, years: 1 });
    expect(p.final).toBe(0);
    expect(p.depletedAt).toBe(5);
    expect(p.points.every((x) => x.value >= 0)).toBe(true);
  });
});

describe('monitor IA', () => {
  it('indicadores derivam da base de relatórios', () => {
    const all = monitorStats('all');
    expect(all.news).toBe(1284);
    expect(all.cases).toBe(CASES.length);
    expect(all.hypotheses).toBe(all.cases + all.discarded);
    const byDay = REPORT_DAYS.map((d) => monitorStats(d.date));
    expect(byDay.reduce((s, d) => s + d.news, 0)).toBe(all.news);
    expect(byDay.reduce((s, d) => s + d.discarded, 0)).toBe(all.discarded);
  });

  it('cobre os mercados e temas exigidos, com pelo menos 6 casos', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(6);
    const topics = new Set(CASES.map((c) => c.topic));
    for (const t of ['Juros internacionais', 'Resultado corporativo', 'Paralisação industrial', 'Petróleo', 'Expectativa de inflação', 'Criptoativos'])
      expect(topics.has(t)).toBe(true);
    expect(new Set(CASES.map((c) => c.market))).toEqual(new Set(['b3', 'us', 'crypto', 'tesouro']));
    expect(new Set(CASES.map((c) => c.classification))).toEqual(new Set(['excessiva', 'insuficiente', 'compativel']));
  });

  it('série do ativo fecha na variação informada e a classificação é coerente com a faixa', () => {
    for (const c of CASES) {
      const asset = c.series.find((s) => s.role === 'asset')!;
      expect(seriesChange(c, asset)).toBeCloseTo(c.change, 3);
      expect(c.series.every((s) => s.values.length === c.labels.length)).toBe(true);
      const [lo, hi] = c.expected;
      const inside = c.change >= lo - 1e-9 && c.change <= hi + 1e-9;
      if (c.classification === 'compativel') expect(inside).toBe(true);
      else expect(inside).toBe(false);
      if (c.classification === 'excessiva') expect(Math.abs(c.change)).toBeGreaterThan(Math.max(Math.abs(lo), Math.abs(hi)));
      if (c.classification === 'insuficiente') expect(Math.abs(c.change)).toBeLessThan(Math.min(Math.abs(lo), Math.abs(hi)));
    }
  });

  it('não sugere compra ou venda nas conclusões', () => {
    for (const c of CASES) expect(c.conclusion).not.toMatch(/\b(compre|venda|vender|comprar)\b/i);
  });
});
