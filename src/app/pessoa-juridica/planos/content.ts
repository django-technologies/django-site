// Perguntas frequentes com o modelo comercial aprovado. Não acrescentar condições
// contratuais ainda não definidas (fidelidade, cancelamento, período gratuito ou reajustes).
// Os valores vêm da configuração de preços, para nunca divergirem do configurador.

import { FULL_QUOTE, formatCents } from '@/lib/wealth-pricing';

export const faq: [string, string][] = [
  [
    'Como funciona a cobrança?',
    'O valor mensal é calculado multiplicando o preço da configuração escolhida pela quantidade de clientes ativos do escritório.',
  ],
  ['Existe mensalidade mínima?', 'Não. A cobrança é realizada exclusivamente por cliente ativo.'],
  [
    'Posso escolher módulos diferentes para cada cliente?',
    'A configuração é definida para o escritório e aplicada a todos os seus clientes ativos.',
  ],
  [
    'Existe cobrança adicional por instituição financeira?',
    'Não. As integrações com B3 e Open Finance estão incluídas na consolidação patrimonial.',
  ],
  [
    'Posso alterar os módulos contratados?',
    'Sim. A configuração pode ser ajustada conforme as necessidades do escritório.',
  ],
  [
    'Como funciona o desconto do Django Wealth completo?',
    `Ao contratar a plataforma completa, o valor passa de ${formatCents(FULL_QUOTE.subtotal)} para ${formatCents(FULL_QUOTE.total)} por cliente ativo/mês. O desconto também é aplicado automaticamente quando a combinação selecionada ultrapassa esse valor.`,
  ],
];
