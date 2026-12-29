import { describe, expect, it } from 'vitest';
import { faq } from './content';

describe('perguntas frequentes', () => {
  it('seis perguntas aprovadas, na ordem', () => {
    expect(faq.map(([q]) => q)).toEqual([
      'Como funciona a cobrança?',
      'Existe mensalidade mínima?',
      'Posso escolher módulos diferentes para cada cliente?',
      'Existe cobrança adicional por instituição financeira?',
      'Posso alterar os módulos contratados?',
      'Como funciona o desconto do Django Wealth completo?',
    ]);
  });

  it('os valores do pacote acompanham a configuração de preços', () => {
    expect(faq[5][1].replace(/\u00a0/g, ' ')).toContain('passa de R$ 109,50 para R$ 89,90 por cliente ativo/mês');
  });

  it('não menciona condições contratuais ainda não definidas', () => {
    expect(faq.flat().join(' ')).not.toMatch(/fidelidade|cancel|gratuit|reajuste|a partir de|sob consulta/i);
  });
});
