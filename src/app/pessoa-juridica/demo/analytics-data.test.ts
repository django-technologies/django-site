import { describe, expect, it, vi } from 'vitest';

describe('análises: identidades financeiras', async () => {
  const random = vi.spyOn(Math, 'random');
  const data = await import('./data');
  const a = await import('./analytics-data');
  const { PERIODS, clients, periodSummary } = data;
  const sample = [clients[0].id, clients[1].id, clients[42].id, clients[85].id, a.OFFICE];

  it('não usa Math.random', () => expect(random).not.toHaveBeenCalled());

  it('rentabilidade acumulada coincide com a Visão geral e o Patrimônio', () => {
    for (const p of PERIODS) {
      expect(a.performance(a.OFFICE, p.id).total).toBeCloseTo(periodSummary(p.id).return, 10);
      for (const c of clients) expect(a.performance(c.id, p.id).total).toBeCloseTo(c.returns[p.id], 9);
    }
  });

  it('retorno excedente e resultado financeiro', () => {
    for (const s of sample)
      for (const p of PERIODS) {
        const perf = a.performance(s, p.id);
        expect(perf.excess).toBeCloseTo((perf.total - perf.cdi) * 100, 10);
        if (s === a.OFFICE) expect(perf.result).toBeCloseTo(periodSummary(p.id).marketGain, 4);
        else {
          const v = data.clientById(s).total;
          expect(perf.result).toBeCloseTo(v - v / (1 + perf.total), 4);
        }
      }
  });

  it('rentabilidade mensal compõe geometricamente o ano e o acumulado', () => {
    for (const s of sample) {
      const rows = a.monthlyTable(s);
      let since = 1;
      for (const row of rows) {
        const ytd = row.months.reduce<number>((g, m) => (m === null ? g : g * (1 + m)), 1) - 1;
        expect(row.ytd).toBeCloseTo(ytd, 12);
        since *= 1 + row.ytd;
        expect(row.cumulative).toBeCloseTo(since - 1, 12);
      }
      // A série completa é a janela de 24 meses.
      expect(rows.at(-1)!.cumulative).toBeCloseTo(a.performance(s, '24M').total, 10);
    }
  });

  it('risco: volatilidade, Sharpe, beta e drawdown coerentes', () => {
    for (const s of sample)
      for (const p of PERIODS) {
        const r = a.risk(s, p.id);
        expect(r.volatility).toBeGreaterThan(0);
        expect(r.sharpe).toBeCloseTo((r.annualReturn - r.annualCdi) / r.volatility, 12);
        expect(r.maxDrawdown).toBeLessThanOrEqual(0);
        expect(Math.min(...r.drawdown)).toBeCloseTo(r.maxDrawdown, 12);
        expect(r.trough).toBeGreaterThanOrEqual(r.peak);
        expect(r.rollingVol).toHaveLength(a.performance(s, p.id).portfolio.length);
        r.rollingVol.forEach((v) => expect(v).toBeGreaterThan(0));
        expect(Number.isFinite(r.beta)).toBe(true);
      }
    const office = a.risk(a.OFFICE, '12M');
    expect(office.volatility).toBeGreaterThan(0.03);
    expect(office.volatility).toBeLessThan(0.15);
  });

  it('correlações: simétricas, diagonal 1 e entre −1 e 1', () => {
    for (const s of sample)
      for (const mode of ['class', 'asset'] as const) {
        const { matrix, labels } = a.correlation(s, '12M', mode);
        expect(matrix).toHaveLength(labels.length);
        matrix.forEach((row, i) =>
          row.forEach((v, j) => {
            expect(v).toBeGreaterThanOrEqual(-1 - 1e-12);
            expect(v).toBeLessThanOrEqual(1 + 1e-12);
            expect(v).toBeCloseTo(matrix[j][i], 12);
            if (i === j) expect(v).toBe(1);
          }),
        );
      }
  });

  it('alocação: atual e referência somam 100% e o desvio é metade da soma absoluta', () => {
    for (const s of sample) {
      const al = a.allocation(s);
      expect(al.rows.reduce((x, r) => x + r.actual, 0)).toBeCloseTo(100, 9);
      expect(al.rows.reduce((x, r) => x + r.reference, 0)).toBeCloseTo(100, 9);
      expect(al.rows.reduce((x, r) => x + r.value, 0)).toBe(a.subjectTotal(s));
      expect(al.deviation).toBeCloseTo(al.rows.reduce((x, r) => x + Math.abs(r.diff), 0) / 2, 12);
    }
  });

  it('atribuição reconcilia com a rentabilidade da carteira', () => {
    for (const s of sample)
      for (const p of PERIODS) {
        const at = a.attribution(s, p.id);
        const byAssets = at.assets.reduce((x, i) => x + i.contribution, 0);
        const byClasses = at.classes.reduce((x, i) => x + i.contribution, 0);
        expect(byClasses).toBeCloseTo(byAssets, 12);
        expect(at.assets.reduce((x, i) => x + i.weight, 0)).toBeCloseTo(1, 12);
        expect(byAssets + at.flows).toBeCloseTo(at.total, 10);
        if (s !== a.OFFICE) expect(at.flows).toBeCloseTo(0, 9);
        at.assets.forEach((i) => expect(i.contribution).toBeCloseTo(i.weight * i.return, 12));
      }
  });
});
