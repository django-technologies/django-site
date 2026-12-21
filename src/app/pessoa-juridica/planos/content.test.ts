import { describe, expect, it } from 'vitest';
import { faq } from './content';

const nbsp = (s: string) => s.replace(/\u00a0/g, ' ');

describe('perguntas frequentes', () => {
  it('explica a cobrança por cliente com exemplo derivado da configuração', () => {
    const answer = faq.find(([q]) => q === 'Como é calculada a mensalidade?')?.[1];
    expect(nbsp(answer ?? '')).toBe(
      'Basta multiplicar o número de clientes ativos pelo valor unitário do plano escolhido. Por exemplo, um escritório com 50 clientes no plano Professional pagaria R$ 750 por mês.',
    );
  });

  it('não menciona mensalidade mínima', () => {
    expect(faq.flat().join(' ')).not.toMatch(/mínim/i);
  });
});
