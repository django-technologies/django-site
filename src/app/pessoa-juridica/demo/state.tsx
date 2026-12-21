'use client';

import { createContext, useContext, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import { DEFAULT_PERIOD, type AssetClassId, type InstitutionGroupId, type PeriodId } from './data';
import type { BenchmarkId, CorrelationMode } from './analytics-data';
import type { Transaction } from './cashflow-data';
import type { IconName } from './icons';

export type FeatureId = 'overview' | 'wealth' | 'analytics' | 'monitor' | 'cashflow';

export const FEATURES: readonly { id: FeatureId; label: string; icon: IconName; description: string }[] = [
  {
    id: 'overview',
    label: 'Visão geral',
    icon: 'home',
    description: 'Acompanhe o patrimônio e o desempenho dos seus clientes.',
  },
  {
    id: 'wealth',
    label: 'Patrimônio',
    icon: 'wallet',
    description: 'Explore a carteira consolidada de cada cliente.',
  },
  {
    id: 'analytics',
    label: 'Análises',
    icon: 'analytics',
    description: 'Entenda o desempenho, os riscos e os fatores que influenciam cada carteira.',
  },
  {
    id: 'monitor',
    label: 'Monitor IA',
    icon: 'spark',
    description: 'Acompanhe acontecimentos de mercado e investigue possíveis distorções de preço.',
  },
  {
    id: 'cashflow',
    label: 'Fluxo de caixa',
    icon: 'flow',
    description: 'Acompanhe receitas, despesas e a capacidade de investimento de cada cliente.',
  },
];

export type SortKey = 'name' | 'total' | 'return' | 'profile' | 'updatedAt';
export type SortState = { key: SortKey; direction: 'asc' | 'desc' };

export type PositionView = 'class' | 'institution' | 'asset';
export type PositionSortKey = 'name' | 'institution' | 'value' | 'share' | 'return';

/** Estado da funcionalidade Patrimônio (preservado ao ampliar a demonstração). */
export type WealthState = {
  /** Cliente selecionado; `null` até a primeira seleção (exibe Marina Vieira). */
  clientId: string | null;
  institution: InstitutionGroupId | null;
  classId: AssetClassId | null;
  view: PositionView;
  query: string;
  sort: { key: PositionSortKey; direction: 'asc' | 'desc' };
  /** Grupos expandidos na tabela de posições. */
  open: string[];
  /** Posição com o painel de detalhes aberto. */
  detail: string | null;
  origins: boolean;
};

export const DEFAULT_CLIENT_ID = 'cli-001';

export type AnalyticsTab = 'returns' | 'risk' | 'allocation' | 'attribution';
export type RiskView = 'drawdown' | 'volatility' | 'correlation';
export type AllocationDimension = 'class' | 'institution' | 'asset';
export type AnalyticsState = {
  /** Carteira analisada: a do cliente selecionado (compartilhado com Patrimônio) ou a do escritório. */
  scope: 'client' | 'office';
  tab: AnalyticsTab;
  /** Referências ocultas no gráfico de rentabilidade (a carteira está sempre visível). */
  hiddenSeries: BenchmarkId[];
  riskView: RiskView;
  volBenchmark: BenchmarkId;
  correlation: CorrelationMode;
  dimension: AllocationDimension;
  focus: string | null;
  attribution: 'class' | 'asset';
};

export type MonitorTab = 'market' | 'report' | 'method';
export type MonitorState = {
  tab: MonitorTab;
  market: string;
  assetClass: string;
  reaction: string;
  date: string;
  query: string;
  /** Caso aberto na investigação detalhada. */
  caseId: string | null;
  reportDate: string;
  /** Casos expandidos no relatório diário. */
  open: string[];
  step: number;
};

export type CashflowTab = 'summary' | 'movements' | 'projections';
export type CashflowSortKey = 'date' | 'description' | 'category' | 'institution' | 'type' | 'amount';
export type ProjectionInputs = {
  /** `null` usa a média dos últimos 12 meses do cliente. */
  income: number | null;
  expenses: number | null;
  incomeGrowth: number;
  inflation: number;
  rate: number;
  years: number;
};
export type CashflowState = {
  tab: CashflowTab;
  months: number;
  query: string;
  category: string | null;
  institution: string | null;
  type: string | null;
  sort: { key: CashflowSortKey; direction: 'asc' | 'desc' };
  page: number;
  /** Categoria alterada manualmente, por id de movimentação. */
  edits: Record<string, string>;
  added: Transaction[];
  form: boolean;
  projection: ProjectionInputs;
};

export type DemoState = {
  feature: FeatureId;
  period: PeriodId;
  /** Oculta valores financeiros (R$). */
  hidden: boolean;
  expanded: boolean;
  clients: { query: string; sort: SortState; page: number };
  wealth: WealthState;
  analytics: AnalyticsState;
  monitor: MonitorState;
  cashflow: CashflowState;
};

type Action =
  | { type: 'feature'; feature: FeatureId }
  | { type: 'period'; period: PeriodId }
  | { type: 'toggleHidden' }
  | { type: 'expanded'; expanded: boolean }
  | { type: 'query'; query: string }
  | { type: 'sort'; key: SortKey }
  | { type: 'page'; page: number }
  | { type: 'openClient'; clientId: string }
  | { type: 'selectClient'; clientId: string }
  | { type: 'filterInstitution'; institution: InstitutionGroupId }
  | { type: 'filterClass'; classId: AssetClassId }
  | { type: 'clearFilters' }
  | { type: 'positionView'; view: PositionView }
  | { type: 'positionQuery'; query: string }
  | { type: 'positionSort'; key: PositionSortKey }
  | { type: 'toggleGroup'; group: string }
  | { type: 'detail'; positionId: string | null }
  | { type: 'origins'; open: boolean }
  | { type: 'analyze'; clientId: string }
  | { type: 'analytics'; patch: Partial<AnalyticsState> }
  | { type: 'toggleSeries'; id: BenchmarkId }
  | { type: 'monitor'; patch: Partial<MonitorState> }
  | { type: 'toggleCase'; id: string }
  | { type: 'investigate'; caseId: string }
  | { type: 'cashflow'; patch: Partial<CashflowState> }
  | { type: 'cashflowFilter'; patch: Partial<Pick<CashflowState, 'query' | 'category' | 'institution' | 'type' | 'months'>> }
  | { type: 'cashflowSort'; key: CashflowSortKey }
  | { type: 'openCategory'; category: string }
  | { type: 'editCategory'; id: string; category: string }
  | { type: 'addTransaction'; transaction: Transaction }
  | { type: 'restoreCashflow' }
  | { type: 'projection'; patch: Partial<ProjectionInputs> };

export type DemoAction = Action;

const initial: DemoState = {
  feature: 'overview',
  period: DEFAULT_PERIOD,
  hidden: false,
  expanded: false,
  clients: { query: '', sort: { key: 'total', direction: 'desc' }, page: 0 },
  wealth: {
    clientId: null,
    institution: null,
    classId: null,
    view: 'class',
    query: '',
    sort: { key: 'value', direction: 'desc' },
    open: [],
    detail: null,
    origins: false,
  },
  analytics: {
    scope: 'client',
    tab: 'returns',
    hiddenSeries: [],
    riskView: 'drawdown',
    volBenchmark: 'ibov',
    correlation: 'class',
    dimension: 'class',
    focus: null,
    attribution: 'class',
  },
  monitor: {
    tab: 'market',
    market: 'all',
    assetClass: 'all',
    reaction: 'all',
    date: 'all',
    query: '',
    caseId: null,
    reportDate: '',
    open: [],
    step: 0,
  },
  cashflow: {
    tab: 'summary',
    months: 12,
    query: '',
    category: null,
    institution: null,
    type: null,
    sort: { key: 'date', direction: 'desc' },
    page: 0,
    edits: {},
    added: [],
    form: false,
    projection: { income: null, expenses: null, incomeGrowth: 0.05, inflation: 0.04, rate: 0.1, years: 10 },
  },
};

const CASHFLOW_FIRST_DIRECTION: Record<CashflowSortKey, 'asc' | 'desc'> = {
  date: 'desc',
  description: 'asc',
  category: 'asc',
  institution: 'asc',
  type: 'asc',
  amount: 'desc',
};

/** Troca de cliente nas telas que dependem dele: limpa filtros do fluxo e valores digitados. */
const cashflowForClient = (c: CashflowState): CashflowState => ({
  ...c,
  query: '',
  category: null,
  institution: null,
  type: null,
  page: 0,
  form: false,
  projection: { ...c.projection, income: null, expenses: null },
});
const analyticsForClient = (a: AnalyticsState): AnalyticsState => ({ ...a, scope: 'client', focus: null });

const POSITION_FIRST_DIRECTION: Record<PositionSortKey, 'asc' | 'desc'> = {
  name: 'asc',
  institution: 'asc',
  value: 'desc',
  share: 'desc',
  return: 'desc',
};

/** Troca de cliente: mantém visualização e ordenação; limpa filtros, busca e painéis. */
const withClient = (wealth: WealthState, clientId: string): WealthState => ({
  ...wealth,
  clientId,
  institution: null,
  classId: null,
  query: '',
  open: [],
  detail: null,
  origins: false,
});

/** Direção inicial de cada coluna ao ser escolhida. */
const FIRST_DIRECTION: Record<SortKey, 'asc' | 'desc'> = {
  name: 'asc',
  total: 'desc',
  return: 'desc',
  profile: 'asc',
  updatedAt: 'desc',
};

function reducer(state: DemoState, action: Action): DemoState {
  switch (action.type) {
    case 'feature':
      return { ...state, feature: action.feature };
    case 'period':
      return { ...state, period: action.period };
    case 'toggleHidden':
      return { ...state, hidden: !state.hidden };
    case 'expanded':
      return { ...state, expanded: action.expanded };
    case 'query':
      return { ...state, clients: { ...state.clients, query: action.query, page: 0 } };
    case 'sort': {
      const { sort } = state.clients;
      const direction =
        sort.key === action.key ? (sort.direction === 'asc' ? 'desc' : 'asc') : FIRST_DIRECTION[action.key];
      return { ...state, clients: { ...state.clients, sort: { key: action.key, direction }, page: 0 } };
    }
    case 'page':
      return { ...state, clients: { ...state.clients, page: action.page } };
    case 'openClient':
    case 'selectClient': {
      const same = (state.wealth.clientId ?? DEFAULT_CLIENT_ID) === action.clientId;
      return {
        ...state,
        feature: action.type === 'openClient' ? 'wealth' : state.feature,
        wealth: withClient(state.wealth, action.clientId),
        analytics: analyticsForClient(state.analytics),
        cashflow: same ? state.cashflow : cashflowForClient(state.cashflow),
      };
    }
    case 'analyze':
      return {
        ...state,
        feature: 'analytics',
        wealth: { ...state.wealth, clientId: action.clientId, detail: null, origins: false },
        analytics: analyticsForClient(state.analytics),
      };
    case 'analytics':
      return { ...state, analytics: { ...state.analytics, ...action.patch } };
    case 'toggleSeries': {
      const list = state.analytics.hiddenSeries;
      return {
        ...state,
        analytics: {
          ...state.analytics,
          hiddenSeries: list.includes(action.id) ? list.filter((x) => x !== action.id) : [...list, action.id],
        },
      };
    }
    case 'monitor':
      return { ...state, monitor: { ...state.monitor, ...action.patch } };
    case 'toggleCase': {
      const open = state.monitor.open.includes(action.id)
        ? state.monitor.open.filter((x) => x !== action.id)
        : [...state.monitor.open, action.id];
      return { ...state, monitor: { ...state.monitor, open } };
    }
    case 'investigate':
      return { ...state, feature: 'monitor', monitor: { ...state.monitor, tab: 'market', caseId: action.caseId } };
    case 'cashflow':
      return { ...state, cashflow: { ...state.cashflow, ...action.patch } };
    case 'cashflowFilter':
      return { ...state, cashflow: { ...state.cashflow, ...action.patch, page: 0 } };
    case 'cashflowSort': {
      const { sort } = state.cashflow;
      const direction =
        sort.key === action.key
          ? sort.direction === 'asc'
            ? 'desc'
            : 'asc'
          : CASHFLOW_FIRST_DIRECTION[action.key];
      return { ...state, cashflow: { ...state.cashflow, sort: { key: action.key, direction }, page: 0 } };
    }
    case 'openCategory':
      return {
        ...state,
        cashflow: {
          ...state.cashflow,
          tab: 'movements',
          category: action.category,
          type: 'despesa',
          institution: null,
          query: '',
          page: 0,
        },
      };
    case 'editCategory':
      if (!action.category) return state;
      return { ...state, cashflow: { ...state.cashflow, edits: { ...state.cashflow.edits, [action.id]: action.category } } };
    case 'addTransaction':
      return {
        ...state,
        cashflow: {
          ...state.cashflow,
          added: [...state.cashflow.added, action.transaction],
          form: false,
          query: '',
          category: null,
          institution: null,
          type: null,
          sort: { key: 'date', direction: 'desc' },
          page: 0,
        },
      };
    case 'restoreCashflow':
      return { ...state, cashflow: { ...initial.cashflow, tab: state.cashflow.tab, months: state.cashflow.months } };
    case 'projection':
      return {
        ...state,
        cashflow: { ...state.cashflow, projection: { ...state.cashflow.projection, ...action.patch } },
      };
    case 'filterInstitution':
      return {
        ...state,
        wealth: {
          ...state.wealth,
          institution: state.wealth.institution === action.institution ? null : action.institution,
        },
      };
    case 'filterClass':
      return {
        ...state,
        wealth: { ...state.wealth, classId: state.wealth.classId === action.classId ? null : action.classId },
      };
    case 'clearFilters':
      return { ...state, wealth: { ...state.wealth, institution: null, classId: null, query: '' } };
    case 'positionView':
      return { ...state, wealth: { ...state.wealth, view: action.view } };
    case 'positionQuery':
      return { ...state, wealth: { ...state.wealth, query: action.query } };
    case 'positionSort': {
      const { sort } = state.wealth;
      const direction =
        sort.key === action.key
          ? sort.direction === 'asc'
            ? 'desc'
            : 'asc'
          : POSITION_FIRST_DIRECTION[action.key];
      return { ...state, wealth: { ...state.wealth, sort: { key: action.key, direction } } };
    }
    case 'toggleGroup': {
      const open = state.wealth.open.includes(action.group)
        ? state.wealth.open.filter((g) => g !== action.group)
        : [...state.wealth.open, action.group];
      return { ...state, wealth: { ...state.wealth, open } };
    }
    case 'detail':
      return { ...state, wealth: { ...state.wealth, detail: action.positionId, origins: false } };
    case 'origins':
      return { ...state, wealth: { ...state.wealth, origins: action.open, detail: null } };
  }
}

const Context = createContext<{ state: DemoState; dispatch: Dispatch<Action> } | null>(null);

/** Estado único da demonstração, compartilhado pelo menu externo, pela sidebar e pelo modo ampliado. */
export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useDemo() {
  const value = useContext(Context);
  if (!value) throw new Error('useDemo deve ser usado dentro de DemoProvider');
  return value;
}
