import { describe, expect, it } from 'vitest';
import {
  CATEGORIES,
  PLANS,
  PRICING,
  SLIDER_STEPS,
  activeClientsLabel,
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
    [1, ['R$ 59', 'R$ 79', 'R$ 99']],
    [10, ['R$ 590', 'R$ 790', 'R$ 990']],
    [30, ['R$ 1.770', 'R$ 2.370', 'R$ 2.970']],
    [100, ['R$ 5.900', 'R$ 7.900', 'R$ 9.900']],
    [300, ['R$ 17.700', 'R$ 23.700', 'R$ 29.700']],
    [1000, ['R$ 59.000', 'R$ 79.000', 'R$ 99.000']],
    [2500, ['R$ 147.500', 'R$ 197.500', 'R$ 247.500']],
  ])('%i clientes', (clients, expected) => {
    expect(prices(clients)).toEqual(expected);
  });

  it('cobra apenas clientes × preço: sem mínimo, taxa fixa ou desconto por volume', () => {
    for (const plan of PLANS) {
      expect(Object.keys(plan).sort()).toEqual(
        ['badge', 'cta', 'description', 'highlights', 'id', 'includesPrevious', 'name', 'pricePerClient'].filter(
          (k) => k !== 'badge' || plan.badge,
        ),
      );
      for (const clients of [1, 2, 7, 19, 21, 333, 999, 1001, 1500, 50_000, PRICING.maxClients]) {
        expect(monthlyPrice(plan, clients)).toBe(clients * plan.pricePerClient);
      }
      // Preço marginal constante: cada cliente a mais custa exatamente o preço do plano.
      expect(monthlyPrice(plan, 5001) - monthlyPrice(plan, 5000)).toBe(plan.pricePerClient);
      expect(monthlyPrice(plan, 2) - monthlyPrice(plan, 1)).toBe(plan.pricePerClient);
    }
  });

  it('valores provisórios definidos no protótipo', () => {
    expect(PLANS.map((p) => [p.id, p.pricePerClient])).toEqual([
      ['essential', 59],
      ['professional', 79],
      ['intelligence', 99],
    ]);
  });

  it('formata quantidades com concordância', () => {
    expect(clientsLabel(1)).toBe('1 cliente');
    expect(clientsLabel(1500)).toBe('1.500 clientes');
    expect(activeClientsLabel(1)).toBe('1 cliente ativo');
    expect(activeClientsLabel(30)).toBe('30 clientes ativos');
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
  it('marcações equidistantes; exemplo inicial de 30 clientes sobre a sua marcação', () => {
    expect(PRICING.marks).toEqual([10, 30, 50, 100, 300, 1000]);
    expect(PRICING.marks.map(markPosition).map((p) => +p.toFixed(3))).toEqual([0.167, 0.333, 0.5, 0.667, 0.833, 1]);
    expect(PRICING.initialClients).toBe(30);
    expect(markPosition(PRICING.initialClients)).toBeCloseTo(1 / 3);
  });

  it('ida e volta preserva cada inteiro de 1 até o fim do slider', () => {
    for (let n = 1; n <= PRICING.sliderMax; n++) expect(sliderToClients(clientsToSlider(n))).toBe(n);
  });

  it('valores acima do slider ficam no fim do trilho', () => {
    expect(clientsToSlider(5000)).toBe(SLIDER_STEPS);
    expect(sliderToClients(SLIDER_STEPS)).toBe(1000);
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

  it('disponibilidade por categoria, na ordem aprovada', () => {
    const availability = CATEGORIES.map((c) => [
      c.id,
      c.features.length,
      PLANS.map((p) => c.features.every((f) => featureIncluded(f.id, p.id))),
    ]);
    expect(availability).toEqual([
      ['consolidacao', 10, [true, true, true]],
      ['fluxo-caixa', 4, [false, true, true]],
      ['quantitativa', 6, [false, true, true]],
      ['contexto', 3, [false, false, true]],
      ['monitor', 7, [false, false, true]],
      ['suporte', 2, [true, true, true]],
    ]);
    expect(PLANS.map((p) => p.name)).toEqual(['Essential', 'Professional', 'Intelligence']);
  });

  it('cards: textos aprovados', () => {
    expect(PLANS.map((p) => [p.badge, p.cta, p.highlights.length + (p.includesPrevious ? 1 : 0)])).toEqual([
      [undefined, 'Agendar demonstração', 10],
      ['Recomendado', 'Agendar demonstração', 8],
      [undefined, 'Agendar demonstração', 8],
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
