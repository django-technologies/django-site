import { gross, positions, records, running, total } from './positions';
import { expect, it } from 'vitest';
import { deepestDrawdown, research as r, simulate } from './research';

it('reproduz os 252 retornos, a distribuição e a volatilidade anualizada', () => {
  expect(simulate()).toEqual(r);
  expect(r.bins.reduce((total, b) => total + b.count, 0)).toBe(252);
  const avg = r.returns.reduce((a, b) => a + b) / 252;
  expect(r.volatility ** 2).toBeCloseTo(
    (252 / 251) * r.returns.reduce((s, v) => s + (v - avg) ** 2, 0),
    10,
  );
  expect(r.price[252]).toBeCloseTo(r.returns.reduce((v, a) => v * (1 + a), 100));
  expect(r.bands[0].center).toBeCloseTo(r.price.slice(0, 20).reduce((a, b) => a + b) / 20);
  expect(r.drawdown).toBeCloseTo(
    Math.min(...r.price.map((v, i) => v / Math.max(...r.price.slice(0, i + 1)) - 1)),
  );
});
it('preserva diagonal unitária, simetria e sinais das correlações', () => {
  expect(r.matrix).toHaveLength(5);
  r.matrix.forEach((row, i) =>
    row.forEach((v, j) => {
      expect(v).toBeCloseTo(r.matrix[j][i], 12);
      expect(Math.abs(v)).toBeLessThanOrEqual(1);
      if (i === j) expect(v).toBe(1);
    }),
  );
  expect(Math.min(...r.matrix.flat())).toBeLessThan(0);
});

it('contabiliza a posição A17 uma única vez', () => {
  expect(positions.filter((p) => p.id === 'A17')).toHaveLength(1);
  expect(positions.find((p) => p.id === 'A17')?.sources).toEqual(['B3', 'Open Finance']);
  expect(total).toBe(247000);
  expect(gross).toBe(332000);
  expect(gross - total).toBe(85000);
  expect(running).toEqual([85000, 127000, 247000]);
  expect(records.filter((p) => p.id === 'A17').every((p) => p.value === 85000)).toBe(true);
});

it('alinha a janela de 20 pregões e o drawdown à série exibida', () => {
  // A primeira banda usa os pregões 0 a 19 e corresponde ao pregão 19.
  expect(r.price.length - r.bands.length).toBe(19);
  const last = r.price.slice(-20).reduce((a, b) => a + b) / 20;
  expect(r.bands[r.bands.length - 1].center).toBeCloseTo(last);
  const span = deepestDrawdown(r.price);
  expect(span.depth).toBeCloseTo(r.drawdown, 12);
  expect(span.peak).toBeLessThan(span.trough);
  expect(r.price[span.trough] / r.price[span.peak] - 1).toBeCloseTo(r.drawdown, 12);
});

it('ajusta a curva normal à mesma área do histograma', () => {
  const step = r.bins[0].end - r.bins[0].start;
  const radius = -r.bins[0].start;
  // Integração numérica da densidade escalada (101 pontos em [−radius, radius]).
  const dx = (2 * radius) / 100;
  const area = r.normal.reduce((s, v, i) => s + (i === 0 || i === 100 ? v / 2 : v), 0) * dx;
  expect(area / step).toBeGreaterThan(0.97 * 252);
  expect(area / step).toBeLessThanOrEqual(252);
});
