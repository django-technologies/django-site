export const assets = [
  { name: 'Renda fixa', position: 'Título pós-fixado', weight: 40, color: '#13513a' },
  { name: 'Ações', position: 'Carteira industrial', weight: 25, color: '#52cd40' },
  { name: 'Fundos', position: 'Fundo multimercado', weight: 15, color: '#85ad9d' },
  { name: 'Investimentos internacionais', position: 'ETF global', weight: 12, color: '#58718c' },
  { name: 'Caixa', position: 'Reserva líquida', weight: 8, color: '#c6c9bd' },
];

export const clients = [
  ['Cliente 018', 'Consultoria', 6250000, 12.78],
  ['Cliente 032', 'Family office', 5100000, 9.42],
  ['Cliente 047', 'Assessoria', 4500000, 10.15],
  ['Cliente 054', 'Consultoria', 3200000, 8.65],
] as const;

export const sources = [
  ['B3', 'Ações', 'A17', 180000, '09h00'],
  ['Open Finance', 'Ações', 'A17', 180000, '09h03'],
  ['Instituição A', 'Renda fixa', 'R21', 420000, '09h05'],
  ['Instituição B', 'Fundos', 'F33', 300000, '09h10'],
  ['Investimentos adicionais', 'Imóvel', 'I05', 100000, '09h12'],
] as const;

export const incomes = ['Salário', 'Aluguéis', 'Outras receitas', 'Retiradas'];
export const uses = [
  'Moradia',
  'Alimentação',
  'Transporte',
  'Saúde',
  'Educação',
  'Lazer',
  'Outras despesas',
  'Aportes',
  'Saldo disponível',
];
export const months = [
  {
    name: 'Outubro',
    incoming: [31000, 8000, 3000, 2000],
    outgoing: [8500, 3000, 2000, 2500, 3000, 3000, 4000, 12000, 6000],
  },
  {
    name: 'Novembro',
    incoming: [32000, 8000, 4000, 0],
    outgoing: [8500, 3000, 2000, 2500, 3000, 3000, 2000, 14000, 6000],
  },
  {
    name: 'Dezembro',
    incoming: [32000, 8000, 5000, 0],
    outgoing: [8500, 3500, 2000, 2500, 3000, 3500, 2000, 15000, 5000],
  },
];

export const reaction = [
  {
    name: 'Companhia',
    color: '#67e855',
    values: [0, 0.1, -0.2, 0.1, 0, -2.3, -5.2, -4.7, -6.1, -6.8, -7.5, -7.1, -8.4],
  },
  {
    name: 'Comparáveis',
    color: '#f1bf76',
    values: [0, 0.2, 0.1, 0.25, 0, -0.3, -0.6, -0.4, -0.8, -1, -0.9, -1.3, -1.2],
  },
  {
    name: 'Setor',
    color: '#88b6fd',
    values: [0, -0.1, -0.3, -0.2, 0, 0.1, -0.2, -0.5, -0.35, -0.6, -0.5, -0.8, -0.9],
  },
  {
    name: 'Mercado',
    color: '#eee',
    values: [0, -0.2, 0.05, 0.15, 0, -0.1, 0.12, -0.1, -0.2, -0.32, -0.48, -0.42, -0.6],
  },
];
