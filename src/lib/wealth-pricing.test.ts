import { describe, expect, it } from 'vitest';
import {
  FULL_DISCOUNT_PERCENT,
  FULL_QUOTE,
  INITIAL_SELECTION,
  MODULES,
  PRICING,
  activeClientsLabel,
  clientsLabel,
  configurationLabel,
  formatCents,
  monthlyTotal,
  parseClients,
  parseClientsParam,
  parseModulesParam,
  quote,
  resolveSelection,
  selectAll,
  toggleModule,
  upgradeOffer,
  type ModuleId,
  type Selection,
} from './wealth-pricing';

const ALL = MODULES.map((m) => m.id);
/** Intl separa "R$" com espaço não separável. */
const brl = (cents: number) => formatCents(cents).replace(/\u00a0/g, ' ');
const click = (...ids: ModuleId[]) => ids.reduce<Selection>(toggleModule, INITIAL_SELECTION);
const ids = (s: Selection) => resolveSelection(s).modules.map((m) => m.id);

describe('preço por cliente', () => {
  it('valores aprovados, em centavos', () => {
    expect(Object.fromEntries(MODULES.map((m) => [m.id, m.price]))).toEqual({
      consolidacao: 5990,
      'fluxo-de-caixa': 990,
      inteligencia: 990,
      contexto: 990,
      'monitor-ia': 1990,
    });
    expect(PRICING.fullPackage).toBe(8990);
  });

  it.each<[string, ModuleId[], string, boolean]>([
    ['somente consolidação', [], 'R$ 59,90', false],
    ['+ Fluxo de Caixa', ['fluxo-de-caixa'], 'R$ 69,80', false],
    ['+ Inteligência + Contexto', ['inteligencia', 'contexto'], 'R$ 79,70', false],
    ['+ três convencionais', ['fluxo-de-caixa', 'inteligencia', 'contexto'], 'R$ 89,60', false],
    ['+ Monitor de IA', ['monitor-ia'], 'R$ 79,80', false],
    ['+ Monitor de IA + um convencional', ['monitor-ia', 'contexto'], 'R$ 89,70', false],
    ['+ Monitor de IA + dois convencionais', ['monitor-ia', 'contexto', 'inteligencia'], 'R$ 89,90', true],
    ['todos', ['fluxo-de-caixa', 'inteligencia', 'contexto', 'monitor-ia'], 'R$ 89,90', true],
  ])('%s', (_label, modules, price, full) => {
    const r = resolveSelection(click(...modules));
    expect(brl(r.total)).toBe(price);
    expect(r.fullPackage).toBe(full);
    expect(r.modules).toHaveLength(full ? MODULES.length : modules.length + 1);
    // O servidor chega ao mesmo preço a partir dos módulos enviados.
    expect(quote(r.modules.map((m) => m.id)).total).toBe(r.total);
  });

  it('nenhuma combinação custa mais que o pacote ou que a própria soma', () => {
    const optional = ALL.slice(1);
    for (let mask = 0; mask < 2 ** optional.length; mask++) {
      const q = quote(optional.filter((_, i) => mask & (1 << i)));
      expect(q.total).toBe(Math.min(q.subtotal, 8990));
      expect(q.discount).toBe(q.subtotal - q.total);
    }
  });

  it('pacote completo: subtotal, desconto e percentual', () => {
    expect([FULL_QUOTE.subtotal, FULL_QUOTE.discount, FULL_QUOTE.total].map(brl)).toEqual(['R$ 109,50', 'R$ 19,60', 'R$ 89,90']);
    expect(FULL_DISCOUNT_PERCENT).toBe(18);
  });

  it.each([
    [5990, 100, 'R$ 5.990,00'],
    [8990, 100, 'R$ 8.990,00'],
    [8990, 300, 'R$ 26.970,00'],
    [8990, 1, 'R$ 89,90'],
  ])('mensalidade: %i × %i', (price, clients, total) => {
    expect(brl(monthlyTotal(price, clients))).toBe(total);
  });
});

describe('seleção', () => {
  it('a consolidação não pode ser removida', () => {
    expect(ids(toggleModule(INITIAL_SELECTION, 'consolidacao'))).toEqual(['consolidacao']);
  });

  it('o pacote concede o que falta sem alterar a escolha manual', () => {
    const s = click('monitor-ia', 'contexto', 'inteligencia');
    expect(s.manual).not.toContain('fluxo-de-caixa');
    expect(resolveSelection(s).granted).toEqual(['fluxo-de-caixa']);
    expect(ids(s)).toEqual(ALL);
  });

  it('ao sair do pacote, o módulo concedido sai junto', () => {
    const s = toggleModule(click('monitor-ia', 'contexto', 'inteligencia'), 'inteligencia');
    expect(ids(s)).toEqual(['consolidacao', 'contexto', 'monitor-ia']);
    expect(brl(resolveSelection(s).total)).toBe('R$ 89,70');
  });

  it('um módulo desmarcado não volta sozinho, mesmo com o pacote valendo', () => {
    for (const start of [selectAll(), click('monitor-ia', 'contexto', 'inteligencia')]) {
      const s = toggleModule(start, 'fluxo-de-caixa');
      const r = resolveSelection(s);
      expect(ids(s)).toEqual(['consolidacao', 'inteligencia', 'contexto', 'monitor-ia']);
      expect([r.subtotal, r.discount, r.total]).toEqual([9960, 970, 8990]);
      expect(r.available.map((m) => m.id)).toEqual(['fluxo-de-caixa']);
      expect(r.contracted.map((m) => m.id)).toEqual(ALL);
      expect(ids(toggleModule(s, 'fluxo-de-caixa'))).toEqual(ALL);
    }
  });

  it('qualquer ordem de remoção desmarca exatamente um clique por vez e chega à consolidação', () => {
    const walk = (s: Selection) => {
      const optional = ids(s).slice(1);
      for (const id of optional) {
        const next = toggleModule(s, id);
        expect(ids(next).slice(1)).toEqual(optional.filter((o) => o !== id));
        walk(next);
      }
    };
    walk(selectAll());
  });

  it('voltar a atingir o pacote libera tudo novamente', () => {
    let s = selectAll();
    for (const id of ['fluxo-de-caixa', 'contexto', 'inteligencia'] as const) s = toggleModule(s, id);
    expect(ids(s)).toEqual(['consolidacao', 'monitor-ia']);
    s = toggleModule(toggleModule(s, 'contexto'), 'inteligencia');
    expect(ids(s)).toEqual(ALL);
  });
});

describe('sugestão do pacote completo', () => {
  const offer = (...modules: ModuleId[]) => upgradeOffer(resolveSelection(click(...modules)));

  it('três módulos convencionais: Monitor de IA por mais R$ 0,30', () => {
    const o = offer('fluxo-de-caixa', 'inteligencia', 'contexto');
    expect(o?.module?.id).toBe('monitor-ia');
    expect(brl(o!.extra)).toBe('R$ 0,30');
  });

  it('Monitor de IA e um convencional: qualquer outro módulo por mais R$ 0,20', () => {
    const o = offer('monitor-ia', 'contexto');
    expect(o).toEqual({ extra: 20, module: undefined });
  });

  it('não aparece longe do pacote nem depois dele', () => {
    expect(offer()).toBeNull();
    expect(offer('monitor-ia')).toBeNull();
    expect(offer('contexto', 'inteligencia')).toBeNull();
    expect(upgradeOffer(resolveSelection(selectAll()))).toBeNull();
    expect(upgradeOffer(resolveSelection(toggleModule(selectAll(), 'contexto')))).toBeNull();
  });

  it('economia mensal: 300 clientes no pacote completo', () => {
    expect(brl(monthlyTotal(FULL_QUOTE.discount, 300))).toBe('R$ 5.880,00');
  });
});

describe('contexto comercial', () => {
  it('módulos da URL: ordem do catálogo, sem repetição, com a consolidação', () => {
    expect(parseModulesParam('contexto,fluxo-de-caixa,contexto')).toEqual(['consolidacao', 'fluxo-de-caixa', 'contexto']);
    for (const bad of ['', 'gold', 'contexto,', 'contexto,gold', undefined, null, 3, [], [{}], Array(6).fill('contexto')]) {
      expect(parseModulesParam(bad)).toBeUndefined();
    }
  });

  it('nome da configuração', () => {
    expect(configurationLabel([])).toBe('Consolidação patrimonial');
    expect(configurationLabel(['contexto'])).toBe('Consolidação patrimonial + Contexto');
    expect(configurationLabel(['contexto', 'inteligencia'])).toBe('Consolidação patrimonial + 2 módulos');
    expect(configurationLabel(ALL)).toBe('Django Wealth completo');
  });

  it('quantidades com concordância', () => {
    expect(clientsLabel(1)).toBe('1 cliente');
    expect(clientsLabel(1500)).toBe('1.500 clientes');
    expect(activeClientsLabel(1)).toBe('1 cliente ativo');
    expect(activeClientsLabel(30)).toBe('30 clientes ativos');
  });
});

describe('textos dos módulos', () => {
  it('sem promessas de rentabilidade, execução automática ou estágio de desenvolvimento', () => {
    const text = MODULES.flatMap((m) => [m.name, m.description, ...m.features]).join(' ');
    expect(text).not.toMatch(/em breve|em desenvolvimento|beta|garanti|execução automática|lucro/i);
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
