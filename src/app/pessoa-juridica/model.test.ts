import { describe, it, expect } from 'vitest';
import { assets, months, reaction } from './data';
import { cash, cashBand, consolidated, overview, portfolio, positions, sum } from './model';

describe('Django Wealth · dados ilustrativos', () => {
  it.each([1, 3, 6, 12, 24])('normaliza retornos, risco e atribuição em %iM', (period) => {
    const p = portfolio(period);
    expect(p).toEqual(portfolio(period));
    for (const l of p.lines) {
      expect(l.values).toHaveLength(period * 21 + 1);
      expect(l.values[0]).toBe(0);
    }
    expect(sum(p.contributions)).toBeCloseTo(p.total, 10);
    expect(Math.max(...p.drawdown)).toBe(0);
    expect(Math.min(...p.drawdown)).toBeLessThan(0);
    expect(p.volatility).toBeGreaterThan(0);
    p.correlations.forEach((row, i) =>
      row.forEach((v, j) => {
        expect(v).toBeCloseTo(p.correlations[j][i], 10);
        expect(Math.abs(v)).toBeLessThanOrEqual(1);
        if (i === j) expect(v).toBeCloseTo(1, 10);
      }),
    );
  });
  it('reconcilia posições, pesos e contribuição negativa', () => {
    expect(sum(assets.map((a) => a.weight))).toBe(100);
    expect(positions).toHaveLength(4);
    expect(consolidated).toBe(1000000);
    expect(Math.min(...portfolio(12).contributions)).toBeLessThan(0);
  });
  it('separa fluxos externos do retorno', () => {
    const { balances, flows, deposits, withdrawals } = overview();
    expect(deposits - withdrawals).toBe(sum(flows));
    let nav = balances[0];
    portfolio(12).returns.forEach((r, i) => {
      nav = nav * (1 + r) + ((i + 1) % 21 === 0 ? flows[Math.floor(i / 21)] : 0);
      expect(nav).toBeCloseTo(balances[i + 1], 4);
    });
    expect(nav).toBeCloseTo(248750000, 4);
  });
  it('conserva valores e espessuras do Sankey nos três meses', () => {
    months.forEach((_, i) => {
      const m = cash(i);
      expect(m.total).toBe(sum(m.outgoing));
      expect(m.savings).toBe(m.outgoing[7] + m.outgoing[8] - m.incoming[3]);
      [m.incoming, m.outgoing].forEach((v, side) => {
        const bands = v.map((_, j) => cashBand(v, j, side));
        expect(sum(bands.map((b) => b.height))).toBeCloseTo(216);
        bands
          .slice(1)
          .forEach((b, j) =>
            expect(b.center - b.height / 2).toBeGreaterThanOrEqual(
              bands[j].center + bands[j].height / 2,
            ),
          );
      });
    });
    expect(cash(2)).toMatchObject({ total: 45000, expenses: 25000, savings: 20000 });
  });
  it('marca o evento e a diferença relativa em pontos percentuais', () => {
    expect(reaction.map((l) => l.values[4])).toEqual([0, 0, 0, 0]);
    expect(reaction[0].values[12] - reaction[1].values[12]).toBeCloseTo(-7.2);
  });
});
