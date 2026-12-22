import { describe, expect, it } from 'vitest';
import { faq } from './content';

describe('perguntas frequentes', () => {
  it('sete perguntas aprovadas, na ordem', () => {
    expect(faq.map(([q]) => q)).toEqual([
      'Como funciona a cobrança?',
      'Existe mensalidade mínima?',
      'Posso contratar planos diferentes para cada cliente?',
      'As integrações com B3 e Open Finance estão incluídas?',
      'Existe cobrança adicional por instituição financeira?',
      'Existe taxa de implantação?',
      'Como funciona o Monitor de IA?',
    ]);
  });

  it('não menciona condições contratuais ainda não definidas', () => {
    expect(faq.flat().join(' ')).not.toMatch(/fidelidade|cancel|gratuit|reajuste|desconto|a partir de|sob consulta/i);
  });
});
