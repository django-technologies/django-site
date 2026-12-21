import { describe, expect, it, vi } from 'vitest';

describe('dados simulados do Django Wealth', async () => {
  const random = vi.spyOn(Math, 'random');
  const data = await import('./data');
  const { TOTAL, clients, history, returns, movements, positions, periodSummary, PERIODS, assetClasses } = data;

  it('não usa Math.random', () => {
    expect(random).not.toHaveBeenCalled();
  });

  it('é determinístico entre carregamentos', async () => {
    vi.resetModules();
    const again = await import('./data');
    expect(again.history.map((p) => p.value)).toEqual(history.map((p) => p.value));
    expect(again.clients).toEqual(clients);
  });

  it('86 clientes somam exatamente o patrimônio consolidado', () => {
    expect(clients).toHaveLength(86);
    expect(new Set(clients.map((c) => c.id)).size).toBe(86);
    expect(clients.reduce((s, c) => s + c.total, 0)).toBe(TOTAL);
    expect(TOTAL).toBe(248_750_000);
    clients.forEach((c) => expect(Number.isInteger(c.total) && c.total > 0).toBe(true));
  });

  it('alocação soma 100% e corresponde ao patrimônio', () => {
    expect(assetClasses.reduce((s, c) => s + c.share, 0)).toBe(100);
    for (const c of assetClasses) {
      const byClients = clients.reduce((s, client) => s + client.allocation[c.id], 0);
      const byPositions = positions.filter((p) => p.classId === c.id).reduce((s, p) => s + p.value, 0);
      expect(byClients).toBe((TOTAL * c.share) / 100);
      expect(byPositions).toBe(byClients);
    }
    expect(data.allocationTotals().map((c) => c.value)).toEqual([104_475_000, 57_212_500, 44_775_000, 24_875_000, 17_412_500]);
  });

  it('posições fecham com a alocação de cada cliente', () => {
    for (const client of clients) {
      const own = positions.filter((p) => p.clientId === client.id);
      expect(own.reduce((s, p) => s + p.value, 0)).toBe(client.total);
      Object.values(client.allocation).forEach((v) => expect(v).toBeGreaterThan(0));
      own.forEach((p) => expect(p.value).toBeGreaterThanOrEqual(0));
    }
  });

  it('série termina exatamente no patrimônio consolidado e é reconstruível', () => {
    expect(history.at(-1)!.value).toBe(TOTAL);
    const flows = new Map<string, number>();
    movements.forEach((m) => flows.set(m.date, (flows.get(m.date) ?? 0) + m.net));
    let value = history[0].value;
    for (let i = 1; i < history.length; i++) {
      value = value * (1 + returns[i]) + (flows.get(history[i].date) ?? 0);
      expect(Math.abs(value - history[i].value)).toBeLessThan(0.01);
    }
  });

  it('movimentações têm aportes e resgates não negativos', () => {
    movements.forEach((m) => {
      expect(m.deposits).toBeGreaterThan(0);
      expect(m.withdrawals).toBeGreaterThan(0);
      expect(m.net).toBe(m.deposits - m.withdrawals);
    });
  });

  it('perfis variados entre os clientes', () => {
    const count = (p: string) => clients.filter((c) => c.profile === p).length;
    ['Conservador', 'Moderado', 'Arrojado'].forEach((p) => expect(count(p)).toBeGreaterThan(12));
  });

  it('cenário de 12 meses: rentabilidade +10,15% e captação R$ 12.480.000', () => {
    const s = periodSummary('12M');
    expect(s.return).toBeCloseTo(0.1015, 12);
    expect(s.netFlow).toBe(12_480_000);
    expect(s.endValue).toBe(TOTAL);
  });

  it('todos os períodos derivam da mesma série e separam fluxos de ganhos', () => {
    for (const p of PERIODS) {
      const s = periodSummary(p.id);
      expect(s.points.at(-1)!.value).toBe(TOTAL);
      expect(s.points[0]).toBe(history[history.length - s.points.length]);
      expect(s.variation).toBeCloseTo(s.netFlow + s.marketGain, 6);
      expect(s.netFlow).toBe(s.deposits - s.withdrawals);
      // TWR recomputada a partir dos retornos diários da janela.
      let growth = 1;
      for (let i = history.length - s.points.length + 1; i < history.length; i++) growth *= 1 + returns[i];
      expect(s.return).toBeCloseTo(growth - 1, 12);
    }
    // Janelas maiores contêm as menores.
    expect(periodSummary('24M').points.length).toBeGreaterThan(periodSummary('12M').points.length);
  });

  it('rentabilidade dos clientes é coerente com a consolidada', () => {
    for (const p of PERIODS) {
      const weighted = clients.reduce((s, c) => s + c.returns[p.id] * c.total, 0) / TOTAL;
      expect(weighted).toBeCloseTo(periodSummary(p.id).return, 12);
    }
    expect(clients.some((c) => c.returns['1M'] < 0)).toBe(true);
  });

  it('série tem quedas e recuperações realistas', () => {
    let peak = 0,
      drawdown = 0;
    for (const r of history) {
      peak = Math.max(peak, r.value);
      drawdown = Math.min(drawdown, r.value / peak - 1);
    }
    expect(drawdown).toBeLessThan(-0.03);
    expect(drawdown).toBeGreaterThan(-0.15);
  });

  it('clientes de destaque e atualizações coerentes', () => {
    expect(clients.slice(0, 5).map((c) => c.name)).toEqual([
      'Marina Vieira',
      'Carlos Lima',
      'Luiza Ribeiro',
      'Rafael Mendes',
      'Fernanda Costa',
    ]);
    clients.forEach((c) => {
      expect(c.updatedAt <= '2026-12-18T23:59').toBe(true);
      expect(c.updatedAt >= '2026-12-16').toBe(true);
    });
  });

  it('Marina Vieira mantém os valores da Visão geral', () => {
    const marina = clients[0];
    expect(marina.name).toBe('Marina Vieira');
    expect(marina.total).toBe(14_350_000);
    expect(marina.profile).toBe('Moderado');
    expect(Math.round(marina.returns['12M'] * 10000) / 100).toBe(8.11);
  });

  it('cada carteira fecha com o cliente por classe, instituição e rentabilidade', () => {
    for (const client of clients) {
      const own = data.clientPositions(client.id);
      expect(own.length).toBeGreaterThanOrEqual(5);
      for (const c of assetClasses) {
        expect(own.filter((p) => p.classId === c.id).reduce((s, p) => s + p.value, 0)).toBe(client.allocation[c.id]);
      }
      expect(data.institutionBreakdown(client.id).reduce((s, g) => s + g.value, 0)).toBe(client.total);
      expect(data.classBreakdown(client.id).reduce((s, g) => s + g.value, 0)).toBe(client.total);
      expect(client.institutionIds.length).toBeGreaterThanOrEqual(2);
      for (const p of PERIODS) {
        // Carteira mantida no período: valores iniciais das posições somam o valor inicial do cliente.
        const start = own.reduce((s, x) => s + x.value / (1 + x.returns[p.id]), 0);
        expect(start / (client.total / (1 + client.returns[p.id])) - 1).toBeCloseTo(0, 10);
        expect(data.holdingReturn(own, p.id)).toBeCloseTo(client.returns[p.id], 9);
      }
      own.forEach((p) => {
        expect(Number.isInteger(p.value) && p.value > 0).toBe(true);
        expect(p.invested).toBeGreaterThan(0);
        const asset = data.assetById(p.assetId);
        expect(asset.classId).toBe(p.classId);
        expect(asset.institutions).toContain(p.institutionId);
        if (asset.price) {
          // Quantidade compatível com o preço de referência do ativo.
          expect(Math.abs((p.quantity! * asset.price) / p.value - 1)).toBeLessThan(0.02);
        }
      });
    }
  });

  it('composições diferentes entre clientes', () => {
    const signature = (id: string) =>
      data
        .clientPositions(id)
        .map((p) => p.assetId + Math.round((p.value / data.clientById(id).total) * 100))
        .join();
    expect(new Set(clients.map((c) => signature(c.id))).size).toBe(clients.length);
  });

  it('reconciliação contabiliza duplicidades uma única vez', () => {
    const examples = new Set<string>();
    for (const client of clients) {
      const r = data.reconciliation(client.id);
      expect(r.total).toBe(client.total);
      expect(r.records).toBe(r.positions + r.duplicates);
      expect(r.sources.reduce((s, x) => s + x.records, 0)).toBe(r.records);
      expect(r.duplicates).toBeGreaterThanOrEqual(1);
      expect(r.example!.source).toBe('B3');
      expect(r.example!.duplicate!.source).toBe('Open Finance');
      examples.add(r.example!.assetId);
    }
    expect(examples.size).toBeGreaterThan(5);
  });

  it('evolução de cada posição termina no valor atual e respeita a rentabilidade do período', () => {
    const p = data.clientPositions(clients[0].id)[0];
    for (const period of PERIODS) {
      const series = data.positionSeries(p, period.id);
      expect(series.at(-1)!.value).toBe(p.value);
      expect(series.at(-1)!.value / series[0].value - 1).toBeCloseTo(p.returns[period.id], 10);
    }
  });
});
