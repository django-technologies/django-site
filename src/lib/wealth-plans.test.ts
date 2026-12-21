import { describe, expect, it } from 'vitest';
import {
  CATEGORIES,
  PLANS,
  PRICING,
  SLIDER_STEPS,
  clientsLabel,
  clientsToSlider,
  featureIncluded,
  formatBRL,
  markPosition,
  monthlyPrice,
  parseClients,
  parseClientsParam,
  sliderToClients,
} from './wealth-plans';

const nbsp = (s: string) => s.replace(/\u00a0/g, ' ');
const prices = (clients: number) => PLANS.map((p) => nbsp(formatBRL(monthlyPrice(p, clients))));

describe('mensalidade', () => {
  it.each([
    [1, ['R$ 10', 'R$ 15', 'R$ 20']],
    [10, ['R$ 100', 'R$ 150', 'R$ 200']],
    [20, ['R$ 200', 'R$ 300', 'R$ 400']],
    [25, ['R$ 250', 'R$ 375', 'R$ 500']],
    [50, ['R$ 500', 'R$ 750', 'R$ 1.000']],
    [100, ['R$ 1.000', 'R$ 1.500', 'R$ 2.000']],
    [500, ['R$ 5.000', 'R$ 7.500', 'R$ 10.000']],
  ])('%i clientes', (clients, expected) => {
    expect(prices(clients)).toEqual(expected);
  });

  it('cobra apenas por cliente ativo, sem mínimo, taxa fixa ou franquia', () => {
    for (const plan of PLANS) {
      expect(Object.keys(plan)).not.toContain('minimumMonthly');
      for (const clients of [1, 2, 7, 19, 21, 333, 1500, PRICING.maxClients]) {
        expect(monthlyPrice(plan, clients)).toBe(clients * plan.pricePerClient);
      }
    }
  });

  it('valores provisórios definidos no protótipo', () => {
    expect(PLANS.map((p) => [p.id, p.pricePerClient])).toEqual([
      ['essential', 10],
      ['professional', 15],
      ['intelligence', 20],
    ]);
  });

  it('formata quantidades com concordância', () => {
    expect(clientsLabel(1)).toBe('1 cliente');
    expect(clientsLabel(1500)).toBe('1.500 clientes');
  });
});

describe('campo de clientes', () => {
  it.each([
    ['50', 50],
    [' 7 ', 7],
    ['1.500', 1500],
    ['600', 600],
  ])('aceita %j', (raw, value) => {
    expect(parseClients(raw)).toEqual({ ok: true, value });
  });

  it.each([
    ['', 'empty', undefined],
    ['   ', 'empty', undefined],
    ['-5', 'negative', 1],
    ['0', 'below', 1],
    ['12,5', 'decimal', 13],
    ['12.4', 'decimal', 12],
    ['0,3', 'decimal', 1],
    ['abc', 'invalid', undefined],
    ['1e3', 'invalid', undefined],
    ['200000', 'above', PRICING.maxClients],
  ])('recusa %j', (raw, reason, suggestion) => {
    const r = parseClients(raw);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe(reason);
      expect(r.suggestion).toBe(suggestion);
    }
  });

  it('parâmetro de URL só aceita inteiros dentro dos limites', () => {
    expect(parseClientsParam('50')).toBe(50);
    expect(parseClientsParam(120)).toBe(120);
    for (const bad of ['0', '-1', '1.5', '50abc', '', '9999999', 'NaN', undefined, null, ['50']]) {
      expect(parseClientsParam(bad)).toBeUndefined();
    }
  });
});

describe('slider', () => {
  it('marcações equidistantes e valor inicial no centro', () => {
    expect(PRICING.marks.map(markPosition).map((p) => +p.toFixed(3))).toEqual([0.167, 0.333, 0.5, 0.667, 0.833, 1]);
    expect(clientsToSlider(PRICING.initialClients)).toBe(SLIDER_STEPS / 2);
  });

  it('ida e volta preserva cada inteiro de 1 a 500', () => {
    for (let n = 1; n <= PRICING.sliderMax; n++) expect(sliderToClients(clientsToSlider(n))).toBe(n);
  });

  it('valores acima do slider ficam no fim do trilho', () => {
    expect(clientsToSlider(5000)).toBe(SLIDER_STEPS);
    expect(sliderToClients(SLIDER_STEPS)).toBe(500);
    expect(sliderToClients(0)).toBe(1);
  });
});

describe('funcionalidades', () => {
  it('cada item dos cards corresponde a funcionalidades incluídas no plano', () => {
    for (const plan of PLANS) {
      for (const item of plan.highlights) {
        expect(item.covers.length).toBeGreaterThan(0);
        for (const f of item.covers) expect(featureIncluded(f, plan.id), `${plan.id}: ${f}`).toBe(true);
      }
    }
  });

  it('planos superiores incluem tudo do anterior e destacam só o que acrescentam', () => {
    PLANS.forEach((plan, i) => {
      expect(plan.includesPrevious).toBe(i > 0);
      if (i === 0) return;
      for (const item of plan.highlights) {
        expect(item.covers.some((f) => !featureIncluded(f, PLANS[i - 1].id)), item.label).toBe(true);
      }
    });
  });

  it('disponibilidade por categoria', () => {
    const availability = CATEGORIES.map((c) => [c.id, PLANS.map((p) => featureIncluded(c.features[0].id, p.id))]);
    expect(availability).toEqual([
      ['consolidacao', [true, true, true]],
      ['analises', [false, true, true]],
      ['planejamento', [false, true, true]],
      ['ia', [false, false, true]],
    ]);
  });

  it('B3 e Open Finance em todos os planos', () => {
    for (const p of PLANS) {
      expect(featureIncluded('b3', p.id)).toBe(true);
      expect(featureIncluded('open-finance', p.id)).toBe(true);
    }
  });

  it('identificadores únicos', () => {
    const ids = CATEGORIES.flatMap((c) => c.features.map((f) => f.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
