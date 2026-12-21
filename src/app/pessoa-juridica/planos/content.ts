import { PLANS, PRICING, clientsLabel, formatBRL, monthlyPrice } from '@/lib/wealth-plans';

// Respostas derivadas da configuração de planos: nenhuma regra além das definidas nela
// (cobrança por cliente ativo; sem fidelidade, descontos, períodos gratuitos, cancelamento, limites ou prazos).

const [essential, professional, intelligence] = PLANS;
const example = PRICING.initialClients;

export const faq: [string, string][] = [
  [
    'Como é calculada a mensalidade?',
    `Basta multiplicar o número de clientes ativos pelo valor unitário do plano escolhido. Por exemplo, um escritório com ${clientsLabel(example)} no plano ${professional.name} pagaria ${formatBRL(monthlyPrice(professional, example))} por mês.`,
  ],
  [
    'Todos os planos incluem B3 e Open Finance?',
    'Sim. A integração com a B3 e com o Open Finance faz parte da consolidação patrimonial, disponível em todos os planos.',
  ],
  [
    'Qual é a diferença entre os planos?',
    `O ${essential.name} reúne a consolidação patrimonial: integrações, reconciliação de posições, evolução patrimonial, rentabilidade e benchmarks. O ${professional.name} inclui tudo do ${essential.name} e acrescenta análises avançadas e planejamento financeiro. O ${intelligence.name} inclui tudo do ${professional.name} e acrescenta o Monitor de investimentos por IA. A comparação acima detalha cada funcionalidade.`,
  ],
  [
    'Como funciona o Monitor IA?',
    `Disponível no plano ${intelligence.name}, o Monitor de investimentos por IA acompanha notícias e documentos corporativos, formula hipóteses econômicas e analisa as reações de mercado, comparando-as com grupos de controle. Os resultados são reunidos em relatórios diários de inteligência, com a identificação de riscos e pontos de atenção.`,
  ],
  [
    'Posso conhecer a plataforma antes de contratar?',
    'Sim. Você pode explorar a demonstração interativa na página do Django Wealth ou agendar uma demonstração personalizada com nossa equipe.',
  ],
  [
    'Como solicitar uma proposta comercial?',
    'Escolha um plano ou clique em "Agendar demonstração" e informe seus dados de contato. O plano escolhido e a quantidade de clientes simulada acompanham a solicitação, e nossa equipe entra em contato para apresentar a proposta comercial.' +
      (PRICING.illustrative ? ' Os valores apresentados nesta página são ilustrativos.' : ''),
  ],
];
