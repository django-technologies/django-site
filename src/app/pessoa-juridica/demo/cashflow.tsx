'use client';

import { useCallback, useId, useMemo, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { AllocationChart } from './allocation-chart';
import {
  CASHFLOW_PERIODS,
  EXPENSE_CATEGORIES,
  MONTHS,
  TX_TYPES,
  categoriesFor,
  effectiveTransactions,
  expenseBreakdown,
  periodMonths,
  project,
  projectionBase,
  summarize,
  typeLabel,
  type Recurrence,
  type Transaction,
  type TxType,
} from './cashflow-data';
import { ClientPicker } from './client-picker';
import { Choice, PageControls, PageHead, Tabs } from './controls';
import { REFERENCE_DATE, clientById, institutionById, monthsBefore, type InstitutionId } from './data';
import { useEscape } from './escape';
import {
  HIDDEN,
  axisMoney,
  cents,
  compactMoney,
  longDate,
  money,
  monthYear,
  listPt,
  percent1,
  plural,
  signedMoney,
} from './format';
import { Icon } from './icons';
import { LineChart, type ChartSeries } from './line-chart';
import { MetricCard } from './metric-card';
import { DEFAULT_CLIENT_ID, useDemo, type CashflowSortKey, type CashflowTab } from './state';
import { useSize } from './use-size';

const TABS: readonly { id: CashflowTab; label: string }[] = [
  { id: 'summary', label: 'Resumo' },
  { id: 'movements', label: 'Movimentações' },
  { id: 'projections', label: 'Projeções' },
];
const PAGE_SIZE = 12;
const INCOME_COLOR = '#2f9e44';
const EXPENSE_COLOR = '#c98a7f';
const BALANCE_COLOR = '#082418';

/** Sinal exibido para cada tipo, do ponto de vista do caixa do cliente. */
const SIGN: Record<TxType, 1 | -1 | 0> = { receita: 1, resgate: 1, despesa: -1, aporte: -1, transferencia: 0 };

function useTransactions(clientId: string) {
  const { state } = useDemo();
  const { edits, added } = state.cashflow;
  return useMemo(() => effectiveTransactions(clientId, edits, added), [clientId, edits, added]);
}

/** Funcionalidade Fluxo de caixa: receitas, despesas e capacidade de investimento do cliente. */
export function CashflowView({ flow }: { flow: boolean }) {
  const { state, dispatch } = useDemo();
  const c = state.cashflow;
  const clientId = state.wealth.clientId ?? DEFAULT_CLIENT_ID;
  const list = useTransactions(clientId);

  return (
    <div className="wd-page wd-cashflow">
      <PageHead title="Fluxo de caixa" description="Acompanhe receitas, despesas e a capacidade de investimento de cada cliente.">
        <PageControls periods={false}>
          {c.tab !== 'projections' && (
            <Choice
              label="Período"
              options={CASHFLOW_PERIODS.map((p) => ({ id: p.months, label: `${p.months}M`, title: p.label }))}
              value={c.months}
              onChange={(months) => dispatch({ type: 'cashflowFilter', patch: { months } })}
            />
          )}
        </PageControls>
      </PageHead>

      <div className="wd-subject">
        <ClientPicker
          clientId={clientId}
          hidden={state.hidden}
          onSelect={(id) => dispatch({ type: 'selectClient', clientId: id })}
        />
        <Tabs
          tabs={TABS}
          value={c.tab}
          onChange={(tab) => dispatch({ type: 'cashflow', patch: { tab } })}
          label="Fluxo de caixa"
          idPrefix="wd-cashflow"
        />
      </div>

      <div className="wd-tab-panel" role="tabpanel" id="wd-cashflow-panel" aria-labelledby={`wd-cashflow-tab-${c.tab}`} key={c.tab}>
        {c.tab === 'summary' && <Summary clientId={clientId} list={list} />}
        {c.tab === 'movements' && <Movements clientId={clientId} list={list} flow={flow} />}
        {c.tab === 'projections' && <Projections clientId={clientId} list={list} />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
   Resumo
   ---------------------------------------------------------------------------------------------- */

function Summary({ clientId, list }: { clientId: string; list: Transaction[] }) {
  const { state, dispatch } = useDemo();
  const { hidden } = state;
  const months = periodMonths(state.cashflow.months);
  const s = summarize(list, months);
  const breakdown = expenseBreakdown(list, months);
  const transfers = list
    .filter((t) => t.type === 'transferencia' && months.includes(t.date.slice(0, 7)))
    .reduce((sum, t) => sum + t.amount, 0);
  const show = (v: number) => (hidden ? 'R$ ' + HIDDEN : money(v));
  const label = CASHFLOW_PERIODS.find((p) => p.months === state.cashflow.months)!.label;
  const partial = months[months.length - 1] === REFERENCE_DATE.slice(0, 7);

  return (
    <>
      <div className="wd-metrics wd-metrics-4">
        <MetricCard
          label="Receitas"
          icon="inflow"
          value={show(s.income)}
          compact={hidden ? undefined : compactMoney(s.income)}
          detail={`Últimos ${label}`}
          hint="Salários, rendimentos, aluguéis e outras receitas. Resgates e transferências entre contas não são receitas."
        />
        <MetricCard
          label="Despesas"
          icon="wallet"
          value={show(s.expenses)}
          compact={hidden ? undefined : compactMoney(s.expenses)}
          detail={`Média de ${hidden ? 'R$ ' + HIDDEN : compactMoney(s.expenses / months.length)} por mês`}
          hint="Gastos do período. Aportes em investimentos e transferências entre contas não são despesas."
        />
        <MetricCard
          label="Saldo do período"
          icon="trend"
          tone={s.balance < 0 ? 'down' : 'up'}
          value={hidden ? 'R$ ' + HIDDEN : signedMoney(s.balance)}
          compact={hidden ? undefined : (s.balance < 0 ? '−' : '+') + compactMoney(Math.abs(s.balance))}
          detail="Receitas − despesas"
        />
        <MetricCard
          label="Taxa de poupança"
          icon="spark"
          tone={s.savingsRate < 0 ? 'down' : 'up'}
          value={percent1(s.savingsRate)}
          detail="Saldo ÷ receitas"
          hint="Parcela das receitas que não foi consumida por despesas no período."
        />
      </div>

      <div className="wd-split">
        <section className="wd-card wd-panel-card">
          <div className="wd-card-head">
            <h3>Receitas e despesas por mês</h3>
            <span>{partial ? 'Dezembro até a data-base' : `Últimos ${label}`}</span>
          </div>
          <div className="wd-series-legend wd-static-legend" aria-hidden="true">
            <span>
              <i style={{ background: INCOME_COLOR }} />
              Receitas
            </span>
            <span>
              <i style={{ background: EXPENSE_COLOR }} />
              Despesas
            </span>
            <span>
              <i className="wd-key-line" style={{ background: BALANCE_COLOR }} />
              Saldo
            </span>
          </div>
          <CashChart rows={s.rows} hidden={hidden} />
        </section>
        <section className="wd-card wd-panel-card wd-allocation-card wd-expense-card">
          <div className="wd-card-head">
            <h3>Despesas por categoria</h3>
            <span>Clique para ver as movimentações</span>
          </div>
          {breakdown.rows.length ? (
            <AllocationChart
              hidden={hidden}
              slices={breakdown.rows}
              total={breakdown.total}
              selected={null}
              onSelect={(category) => dispatch({ type: 'openCategory', category })}
              label="Despesas por categoria no período"
            />
          ) : (
            <p className="wd-empty">Sem despesas no período.</p>
          )}
        </section>
      </div>

      <section className="wd-card wd-panel-card wd-capacity">
        <div className="wd-card-head">
          <h3>Capacidade de investimento</h3>
          <span>Movimentações que não são receitas nem despesas</span>
        </div>
        <dl>
          <div>
            <dt>Saldo disponível</dt>
            <dd data-tone={s.balance < 0 ? 'down' : 'up'}>{hidden ? 'R$ ' + HIDDEN : signedMoney(s.balance)}</dd>
          </div>
          <div>
            <dt>Aportes em investimentos</dt>
            <dd>{show(s.contributions)}</dd>
          </div>
          <div>
            <dt>Resgates de investimentos</dt>
            <dd>{show(s.redemptions)}</dd>
          </div>
          <div>
            <dt>Transferências entre contas</dt>
            <dd>{show(transfers)}</dd>
          </div>
        </dl>
        <p className="wd-footnote">
          Aportes e resgates movimentam o patrimônio investido e coincidem com a captação da Visão geral; transferências
          entre contas do próprio cliente não alteram receitas, despesas nem saldo.
        </p>
      </section>
      <span className="wd-sr">{clientById(clientId).name}</span>
    </>
  );
}

function CashChart({ rows, hidden }: { rows: ReturnType<typeof summarize>['rows']; hidden: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const size = useSize(box);
  const [active, setActive] = useState<number | null>(null);
  const geometry = useMemo(() => {
    if (!size || size.width < 80 || size.height < 60) return null;
    const { width: w, height: h, fontSize } = size;
    const values = rows.flatMap((r) => [r.income, r.expenses, r.balance]);
    const max = Math.max(0, ...values);
    const min = Math.min(0, ...values);
    const raw = (max - min) / 4;
    const power = Math.pow(10, Math.floor(Math.log10(raw || 1)));
    const step = ([1, 2, 2.5, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
    const lo = Math.floor(min / step) * step;
    const hi = Math.ceil(max / step) * step;
    const ticks: number[] = [];
    for (let v = lo; v <= hi + step / 2; v += step) ticks.push(v);
    const axisPx = Math.max(10, Math.min(11.5, fontSize * 0.82));
    const left = Math.ceil(Math.max(...ticks.map((t) => axisMoney(t).length)) * axisPx * 0.6 + 12);
    const top = 10,
      bottom = 22,
      right = 8;
    const band = (w - left - right) / rows.length;
    const y = (v: number) => top + (1 - (v - lo) / (hi - lo)) * (h - top - bottom);
    const cx = (i: number) => left + band * (i + 0.5);
    const bar = Math.max(2, Math.min(22, band * 0.3));
    const every = Math.max(1, Math.ceil(rows.length / Math.floor((w - left) / 46)));
    return { w, h, y, cx, bar, ticks, left, right, top, bottom, axisPx, band, every };
  }, [size, rows]);

  const locate = (e: PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setActive(Math.max(0, Math.min(rows.length - 1, Math.floor(((e.clientX - rect.left) / rect.width) * rows.length))));
  };
  const row = active === null ? null : rows[active];
  const fmt = (v: number) => (hidden ? 'R$ ' + HIDDEN : money(v));

  return (
    <div
      className="wd-chart wd-chart-md"
      ref={box}
      tabIndex={0}
      role="group"
      aria-label="Receitas, despesas e saldo por mês. Use as setas para percorrer os meses."
      onBlur={() => setActive(null)}
      onKeyDown={(e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        setActive(Math.max(0, Math.min(rows.length - 1, (active ?? rows.length - 1) + (active === null ? 0 : d))));
      }}
    >
      {geometry && (
        <svg width={geometry.w} height={geometry.h} aria-hidden="true">
          {geometry.ticks.map((t) => (
            <g key={t}>
              <line
                x1={geometry.left}
                x2={geometry.w - geometry.right}
                y1={geometry.y(t)}
                y2={geometry.y(t)}
                className={t === 0 ? 'wd-grid wd-grid-zero' : 'wd-grid'}
              />
              <text x={geometry.left - 8} y={geometry.y(t) + geometry.axisPx * 0.35} textAnchor="end" className="wd-axis" style={{ fontSize: geometry.axisPx }}>
                {hidden ? '•••' : axisMoney(t)}
              </text>
            </g>
          ))}
          {active !== null && (
            <rect
              x={geometry.cx(active) - geometry.band / 2}
              width={geometry.band}
              y={geometry.top}
              height={geometry.h - geometry.top - geometry.bottom}
              className="wd-band-hover"
            />
          )}
          <g className="wd-grow" key={rows.length}>
            {rows.map((r, i) => (
              <g key={r.month}>
                <rect
                  x={geometry.cx(i) - geometry.bar - 1}
                  width={geometry.bar}
                  y={geometry.y(r.income)}
                  height={Math.max(0, geometry.y(0) - geometry.y(r.income))}
                  rx="1.5"
                  fill={INCOME_COLOR}
                />
                <rect
                  x={geometry.cx(i) + 1}
                  width={geometry.bar}
                  y={geometry.y(r.expenses)}
                  height={Math.max(0, geometry.y(0) - geometry.y(r.expenses))}
                  rx="1.5"
                  fill={EXPENSE_COLOR}
                />
              </g>
            ))}
          </g>
          <path
            d={rows.map((r, i) => `${i ? 'L' : 'M'}${geometry.cx(i).toFixed(1)} ${geometry.y(r.balance).toFixed(1)}`).join('')}
            className="wd-series"
            stroke={BALANCE_COLOR}
            strokeWidth="1.8"
          />
          {rows.map((r, i) => (
            <circle key={r.month} cx={geometry.cx(i)} cy={geometry.y(r.balance)} r={active === i ? 4 : 2.5} className="wd-mdot" stroke={BALANCE_COLOR} />
          ))}
          {rows.map((r, i) =>
            i % geometry.every === 0 ? (
              <text key={r.month} x={geometry.cx(i)} y={geometry.h - 6} textAnchor="middle" className="wd-axis" style={{ fontSize: geometry.axisPx }}>
                {monthYear(r.month + '-01')}
              </text>
            ) : null,
          )}
          <rect
            x={geometry.left}
            y={geometry.top}
            width={Math.max(0, geometry.w - geometry.left - geometry.right)}
            height={Math.max(0, geometry.h - geometry.top - geometry.bottom)}
            fill="transparent"
            className="wd-hit"
            onPointerMove={locate}
            onPointerDown={locate}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
          />
        </svg>
      )}
      {geometry && row && active !== null && (
        <div
          className="wd-tooltip wd-tooltip-multi"
          style={{ left: geometry.cx(active), top: geometry.top }}
          data-side={geometry.w - geometry.cx(active) > 15 * (size?.fontSize ?? 13) ? 'right' : geometry.cx(active) > 15 * (size?.fontSize ?? 13) ? 'left' : 'center'}
          data-low="true"
        >
          <span>
            {monthYear(row.month + '-01')}
            {row.month === REFERENCE_DATE.slice(0, 7) ? ' (até 18/12)' : ''}
          </span>
          <ul>
            <li>
              <i style={{ background: INCOME_COLOR }} />
              Receitas <b>{fmt(row.income)}</b>
            </li>
            <li>
              <i style={{ background: EXPENSE_COLOR }} />
              Despesas <b>{fmt(row.expenses)}</b>
            </li>
            <li data-main="">
              <i style={{ background: BALANCE_COLOR }} />
              Saldo <b>{hidden ? 'R$ ' + HIDDEN : signedMoney(row.balance)}</b>
            </li>
          </ul>
        </div>
      )}
      <p className="wd-sr" aria-live="polite">
        {row ? `${monthYear(row.month + '-01')}: receitas ${fmt(row.income)}, despesas ${fmt(row.expenses)}` : ''}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
   Movimentações
   ---------------------------------------------------------------------------------------------- */

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const ALL_CATEGORIES = [
  ...EXPENSE_CATEGORIES.map((c) => c.id),
  ...categoriesFor('receita'),
  ...categoriesFor('transferencia'),
  ...categoriesFor('aporte'),
];

function Movements({ clientId, list, flow }: { clientId: string; list: Transaction[]; flow: boolean }) {
  const { state, dispatch } = useDemo();
  const c = state.cashflow;
  const { hidden } = state;
  const months = periodMonths(c.months);
  const client = clientById(clientId);
  const institutions = [...new Set(list.map((t) => t.institutionId))];
  const opener = useRef<HTMLElement | null>(null);

  const rows = useMemo(() => {
    const term = normalize(c.query.trim());
    const filtered = list.filter(
      (t) =>
        months.includes(t.date.slice(0, 7)) &&
        (!c.category || t.category === c.category) &&
        (!c.institution || t.institutionId === c.institution) &&
        (!c.type || t.type === c.type) &&
        (!term || normalize(`${t.description} ${t.category}`).includes(term)),
    );
    const dir = c.sort.direction === 'asc' ? 1 : -1;
    const key = (t: Transaction): string | number =>
      c.sort.key === 'amount'
        ? SIGN[t.type] * t.amount
        : c.sort.key === 'institution'
          ? institutionById(t.institutionId).name
          : c.sort.key === 'type'
            ? typeLabel(t.type)
            : t[c.sort.key];
    return [...filtered].sort((a, b) => {
      const ka = key(a),
        kb = key(b);
      const cmp = typeof ka === 'number' ? ka - (kb as number) : ka.localeCompare(kb as string, 'pt-BR');
      return cmp * dir || b.date.localeCompare(a.date) || a.id.localeCompare(b.id);
    });
  }, [list, months, c.query, c.category, c.institution, c.type, c.sort]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(c.page, pages - 1);
  const visible = rows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const changed = Object.keys(c.edits).length > 0 || c.added.length > 0;
  const filtered = c.query || c.category || c.institution || c.type;
  const totalIn = rows.filter((t) => SIGN[t.type] > 0).reduce((s, t) => s + t.amount, 0);
  const totalOut = rows.filter((t) => SIGN[t.type] < 0).reduce((s, t) => s + t.amount, 0);

  const header = (key: CashflowSortKey, label: string, num = false) => (
    <th scope="col" className={num ? 'wd-num' : undefined} aria-sort={c.sort.key === key ? (c.sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}>
      <button type="button" onClick={() => dispatch({ type: 'cashflowSort', key })}>
        {label}
        <Icon name="sort" className={c.sort.key === key ? 'wd-sorted' : undefined} />
      </button>
    </th>
  );
  const closeForm = useCallback(() => {
    dispatch({ type: 'cashflow', patch: { form: false } });
    const node = opener.current;
    if (node?.isConnected) node.focus({ preventScroll: true });
  }, [dispatch]);

  return (
    <section className="wd-card wd-panel-card wd-movements">
      <div className="wd-movements-bar">
        <label className="wd-search">
          <Icon name="search" />
          <span className="wd-sr">Buscar movimentações</span>
          <input
            type="search"
            placeholder="Buscar descrição"
            value={c.query}
            onChange={(e) => dispatch({ type: 'cashflowFilter', patch: { query: e.target.value } })}
          />
        </label>
        <label className="wd-select">
          <span>Categoria</span>
          <select value={c.category ?? ''} onChange={(e) => dispatch({ type: 'cashflowFilter', patch: { category: e.target.value || null } })}>
            <option value="">Todas</option>
            {ALL_CATEGORIES.map((x) => (
              <option key={x} value={x}>
                {x}
              </option>
            ))}
          </select>
          <Icon name="chevronDown" />
        </label>
        <label className="wd-select">
          <span>Instituição</span>
          <select
            value={c.institution ?? ''}
            onChange={(e) => dispatch({ type: 'cashflowFilter', patch: { institution: e.target.value || null } })}
          >
            <option value="">Todas</option>
            {institutions.map((x) => (
              <option key={x} value={x}>
                {institutionById(x).name}
              </option>
            ))}
          </select>
          <Icon name="chevronDown" />
        </label>
        <label className="wd-select">
          <span>Tipo</span>
          <select value={c.type ?? ''} onChange={(e) => dispatch({ type: 'cashflowFilter', patch: { type: e.target.value || null } })}>
            <option value="">Todos</option>
            {TX_TYPES.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
          <Icon name="chevronDown" />
        </label>
        <span className="wd-movements-actions">
          {changed && (
            <button type="button" className="wd-button wd-button-quiet" onClick={() => dispatch({ type: 'restoreCashflow' })}>
              <Icon name="restore" />
              Restaurar dados originais
            </button>
          )}
          <button
            type="button"
            className="wd-button"
            aria-haspopup="dialog"
            onClick={(e) => {
              opener.current = e.currentTarget;
              dispatch({ type: 'cashflow', patch: { form: true } });
            }}
          >
            <Icon name="plus" />
            Adicionar
          </button>
        </span>
      </div>
      {filtered && (
        <div className="wd-filters">
          {c.category && <span className="wd-chip">Categoria: {c.category}</span>}
          {c.type && <span className="wd-chip">Tipo: {typeLabel(c.type as TxType)}</span>}
          {c.institution && <span className="wd-chip">{institutionById(c.institution as InstitutionId).name}</span>}
          {c.query && <span className="wd-chip">Busca: “{c.query}”</span>}
          <button
            type="button"
            className="wd-clear"
            onClick={() => dispatch({ type: 'cashflowFilter', patch: { query: '', category: null, institution: null, type: null } })}
          >
            Limpar filtros
          </button>
        </div>
      )}
      <div className="wd-table-scroll wd-tx-table">
        <table>
          <thead>
            <tr>
              {flow ? (
                header('date', 'Data e descrição')
              ) : (
                <>
                  {header('date', 'Data')}
                  {header('description', 'Descrição')}
                  {header('category', 'Categoria')}
                  {header('institution', 'Instituição')}
                  {header('type', 'Tipo')}
                </>
              )}
              {header('amount', 'Valor', true)}
            </tr>
          </thead>
          <tbody>
            {visible.map((t) => {
              const category =
                t.type === 'despesa' || t.type === 'receita' ? (
                  <label className="wd-inline-select" data-edited={c.edits[t.id] ? '' : undefined}>
                    <span className="wd-sr">Categoria de {t.description}</span>
                    <span className="wd-inline-value" aria-hidden="true">
                      {t.category}
                    </span>
                    <select
                      value={t.category}
                      onChange={(e) => dispatch({ type: 'editCategory', id: t.id, category: e.target.value })}
                    >
                      {categoriesFor(t.type).map((x) => (
                        <option key={x} value={x}>
                          {x}
                        </option>
                      ))}
                    </select>
                    <Icon name="chevronDown" />
                  </label>
                ) : (
                  <span className="wd-tx-cat">{t.category}</span>
                );
              const note = [t.manual ? 'Adicionada' : '', t.recurrence !== 'Única' ? t.recurrence : ''].filter(Boolean).join(' · ');
              const value = (
                <td className="wd-num wd-tx-value" data-tone={SIGN[t.type] > 0 ? 'up' : undefined} data-type={t.type}>
                  {hidden ? 'R$ ' + HIDDEN : (SIGN[t.type] > 0 ? '+' : SIGN[t.type] < 0 ? '−' : '') + cents(t.amount)}
                  <small>{typeLabel(t.type)}</small>
                </td>
              );
              return flow ? (
                <tr key={t.id} data-type={t.type} data-manual={t.manual || undefined}>
                  <th scope="row">
                    <span className="wd-tx-desc">
                      {t.description}
                      <small>
                        {longDate(t.date)} · {institutionById(t.institutionId).name}
                        {note ? ' · ' + note : ''}
                      </small>
                    </span>
                    {category}
                  </th>
                  {value}
                </tr>
              ) : (
                <tr key={t.id} data-type={t.type} data-manual={t.manual || undefined}>
                  <td className="wd-tx-date">
                    {longDate(t.date).slice(0, 5)}
                    <small>/{t.date.slice(2, 4)}</small>
                  </td>
                  <th scope="row">
                    <span className="wd-tx-desc">
                      {t.description}
                      {note && <small>{note}</small>}
                    </span>
                  </th>
                  <td>{category}</td>
                  <td className="wd-tx-inst">{institutionById(t.institutionId).name}</td>
                  <td>
                    <span className="wd-tx-type" data-type={t.type}>
                      {typeLabel(t.type)}
                    </span>
                  </td>
                  {value}
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && <p className="wd-empty">Nenhuma movimentação encontrada para os filtros e o período.</p>}
      </div>
      <div className="wd-pager">
        <span>
          {plural(rows.length, 'movimentação', 'movimentações')} · entradas {hidden ? 'R$ ' + HIDDEN : compactMoney(totalIn)} · saídas{' '}
          {hidden ? 'R$ ' + HIDDEN : compactMoney(totalOut)}
        </span>
        <div>
          <button type="button" aria-label="Página anterior" disabled={page === 0} onClick={() => dispatch({ type: 'cashflow', patch: { page: page - 1 } })}>
            <Icon name="chevronLeft" />
          </button>
          <span>
            {page + 1} de {pages}
          </span>
          <button
            type="button"
            aria-label="Próxima página"
            disabled={page >= pages - 1}
            onClick={() => dispatch({ type: 'cashflow', patch: { page: page + 1 } })}
          >
            <Icon name="chevronRight" />
          </button>
        </div>
      </div>
      {c.form && <TransactionForm clientId={clientId} institutions={client.institutionIds} onClose={closeForm} />}
    </section>
  );
}

const nextId = (() => {
  let n = 0;
  return (clientId: string) => `${clientId}-manual-${++n}`;
})();

function TransactionForm({
  clientId,
  institutions,
  onClose,
}: {
  clientId: string;
  institutions: readonly InstitutionId[];
  onClose: () => void;
}) {
  const { dispatch } = useDemo();
  const id = useId();
  const [type, setType] = useState<TxType>('despesa');
  const [category, setCategory] = useState<string>(categoriesFor('despesa')[0]);
  const [error, setError] = useState<string | null>(null);
  useEscape(onClose, true, 1);
  const min = MONTHS[0] + '-01';

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const description = String(data.get('description') ?? '').trim();
    const amount = Number(String(data.get('amount') ?? '').replace(/\./g, '').replace(',', '.'));
    const date = String(data.get('date') ?? '');
    if (!description) return setError('Informe uma descrição.');
    if (!Number.isFinite(amount) || amount <= 0) return setError('Informe um valor maior que zero.');
    if (!date || date < min || date > REFERENCE_DATE) return setError(`Informe uma data entre ${longDate(min)} e ${longDate(REFERENCE_DATE)}.`);
    dispatch({
      type: 'addTransaction',
      transaction: {
        id: nextId(clientId),
        clientId,
        description,
        amount: Math.round(amount * 100) / 100,
        date,
        type,
        category,
        institutionId: String(data.get('institution')) as InstitutionId,
        recurrence: String(data.get('recurrence')) as Recurrence,
        manual: true,
      },
    });
  }

  return (
    <div className="wd-layer">
      <div className="wd-scrim" onClick={onClose} />
      <form className="wd-drawer wd-form" role="dialog" aria-modal="true" aria-labelledby={id + 'title'} onSubmit={submit} noValidate>
        <div className="wd-drawer-head">
          <div>
            <h3 id={id + 'title'}>Nova movimentação</h3>
            <p>{clientById(clientId).name}</p>
          </div>
          <button type="button" className="wd-ghost" aria-label="Fechar" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        <div className="wd-drawer-body">
          <label className="wd-field">
            <span>Descrição</span>
            <input name="description" autoFocus maxLength={60} placeholder="Ex.: Mensalidade do curso" />
          </label>
          <div className="wd-field-row">
            <label className="wd-field">
              <span>Valor (R$)</span>
              <input name="amount" inputMode="decimal" placeholder="0,00" />
            </label>
            <label className="wd-field">
              <span>Data</span>
              <input name="date" type="date" min={min} max={REFERENCE_DATE} defaultValue={REFERENCE_DATE} />
            </label>
          </div>
          <div className="wd-field-row">
            <label className="wd-field">
              <span>Tipo</span>
              <select
                name="type"
                value={type}
                onChange={(e) => {
                  const next = e.target.value as TxType;
                  setType(next);
                  setCategory(categoriesFor(next)[0]);
                }}
              >
                {TX_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="wd-field">
              <span>Categoria</span>
              <select name="category" value={category} onChange={(e) => setCategory(e.target.value)}>
                {categoriesFor(type).map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="wd-field-row">
            <label className="wd-field">
              <span>Instituição</span>
              <select name="institution" defaultValue={institutions[0]}>
                {institutions.map((x) => (
                  <option key={x} value={x}>
                    {institutionById(x).name}
                  </option>
                ))}
              </select>
            </label>
            <label className="wd-field">
              <span>Recorrência</span>
              <select name="recurrence" defaultValue="Única">
                <option>Única</option>
                <option>Mensal</option>
                <option>Anual</option>
              </select>
            </label>
          </div>
          <p className="wd-form-note">
            {type === 'transferencia'
              ? 'Transferências entre contas do próprio cliente não entram em receitas nem despesas.'
              : type === 'resgate'
                ? 'Resgates retornam recursos investidos e não são considerados receita nova.'
                : type === 'aporte'
                  ? 'Aportes destinam recursos aos investimentos e não são considerados despesa.'
                  : 'A movimentação passa a compor o resumo, os gráficos e as projeções imediatamente.'}
          </p>
          {error && (
            <p className="wd-form-error" role="alert">
              {error}
            </p>
          )}
          <div className="wd-form-actions">
            <button type="button" className="wd-button wd-button-quiet" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="wd-button">
              Adicionar movimentação
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
   Projeções
   ---------------------------------------------------------------------------------------------- */

const HORIZONS = [1, 3, 5, 10, 20] as const;
const GROUPED = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const SCENARIOS = [
  { id: 'conservador', name: 'Conservador', delta: -0.03, color: '#8b948f' },
  { id: 'base', name: 'Base', delta: 0, color: '#2f9e44' },
  { id: 'otimista', name: 'Otimista', delta: 0.03, color: '#1f6f78' },
] as const;

function NumberField({
  label,
  value,
  onChange,
  suffix,
  step,
  min,
  max,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  step: number;
  min: number;
  max: number;
  hint?: string;
}) {
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? GROUPED.format(value);
  return (
    <label className="wd-field wd-number">
      <span title={hint}>{label}</span>
      <span className="wd-number-box">
        <input
          inputMode="decimal"
          value={shown}
          onChange={(e) => {
            setText(e.target.value);
            const v = Number(e.target.value.replace(/\./g, '').replace(',', '.'));
            if (Number.isFinite(v)) onChange(Math.max(min, Math.min(max, v)));
          }}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={() => setText(null)}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
            if (!d) return;
            e.preventDefault();
            setText(null);
            onChange(Math.max(min, Math.min(max, Math.round((value + d * step) * 100) / 100)));
          }}
        />
        {suffix && <small>{suffix}</small>}
      </span>
    </label>
  );
}

function Projections({ clientId, list }: { clientId: string; list: Transaction[] }) {
  const { state, dispatch } = useDemo();
  const { hidden } = state;
  const p = state.cashflow.projection;
  const base = projectionBase(list);
  const client = clientById(clientId);
  const income = p.income ?? base.income;
  const expenses = p.expenses ?? base.expenses;
  const set = (patch: Partial<typeof p>) => dispatch({ type: 'projection', patch });

  const results = useMemo(
    () =>
      SCENARIOS.map((s) => ({
        ...s,
        projection: project({
          initial: client.total,
          income,
          expenses,
          incomeGrowth: p.incomeGrowth,
          inflation: p.inflation,
          rate: Math.max(-0.5, p.rate + s.delta),
          years: p.years,
        }),
      })),
    [client.total, income, expenses, p.incomeGrowth, p.inflation, p.rate, p.years],
  );
  const dates = useMemo(
    () => results[0].projection.points.map((pt) => monthsBefore(REFERENCE_DATE, -pt.month)),
    [results],
  );
  const series = useMemo<ChartSeries[]>(
    () =>
      results.map((r) => ({
        id: r.id,
        name: r.name,
        color: r.color,
        values: r.projection.points.map((pt) => pt.value),
        emphasis: r.id === 'base',
        dashed: r.id !== 'base',
      })),
    [results],
  );
  const main = results[1].projection;
  const show = (v: number) => (hidden ? 'R$ ' + HIDDEN : money(v));
  const depleted = results.filter((r) => r.projection.depletedAt !== null);

  return (
    <>
      <section className="wd-card wd-panel-card wd-projection-inputs">
        <div className="wd-card-head wd-card-head-wrap">
          <h3>
            Premissas<span>Editáveis · valores mensais em reais de hoje</span>
          </h3>
          <span className="wd-projection-head-actions">
            {(p.income !== null || p.expenses !== null) && (
              <button type="button" className="wd-link" onClick={() => set({ income: null, expenses: null })}>
                Usar médias dos últimos 12 meses
              </button>
            )}
            <Choice
              label="Horizonte"
              options={HORIZONS.map((h) => ({ id: h, label: `${h}a`, title: `${h} ${h === 1 ? 'ano' : 'anos'}` }))}
              value={p.years}
              onChange={(years) => set({ years })}
            />
          </span>
        </div>
        <div className="wd-inputs">
          <NumberField label="Receita mensal" value={Math.round(income)} onChange={(income) => set({ income })} suffix="R$" step={1000} min={0} max={10_000_000} />
          <NumberField label="Despesa mensal" value={Math.round(expenses)} onChange={(expenses) => set({ expenses })} suffix="R$" step={1000} min={0} max={10_000_000} />
          <NumberField
            label="Crescimento da receita"
            value={Math.round(p.incomeGrowth * 1000) / 10}
            onChange={(v) => set({ incomeGrowth: v / 100 })}
            suffix="% a.a."
            step={0.5}
            min={-20}
            max={30}
          />
          <NumberField
            label="Inflação"
            value={Math.round(p.inflation * 1000) / 10}
            onChange={(v) => set({ inflation: v / 100 })}
            suffix="% a.a."
            step={0.5}
            min={-5}
            max={30}
            hint="Corrige as despesas e converte o resultado para valores reais."
          />
          <NumberField
            label="Rentabilidade hipotética"
            value={Math.round(p.rate * 1000) / 10}
            onChange={(v) => set({ rate: v / 100 })}
            suffix="% a.a."
            step={0.5}
            min={-20}
            max={40}
            hint="Cenário base; o conservador usa 3 p.p. a menos e o otimista, 3 p.p. a mais."
          />
        </div>
        <p className="wd-footnote">
          Taxas anuais convertidas em mensais equivalentes: (1 + taxa anual)<sup>1/12</sup> − 1. Receitas crescem pela
          taxa informada e despesas, pela inflação.
        </p>
      </section>

      <div className="wd-metrics wd-metrics-5">
        <MetricCard label="Patrimônio inicial" icon="wallet" value={show(client.total)} compact={hidden ? undefined : compactMoney(client.total)} />
        <MetricCard
          label="Aportes líquidos projetados"
          icon="inflow"
          tone={main.contributions < 0 ? 'down' : undefined}
          value={hidden ? 'R$ ' + HIDDEN : signedMoney(main.contributions)}
          compact={hidden ? undefined : (main.contributions < 0 ? '−' : '+') + compactMoney(Math.abs(main.contributions))}
          detail="Soma dos saldos mensais"
          hint="Receitas menos despesas acumuladas no horizonte. Negativo quando o fluxo consome patrimônio."
        />
        <MetricCard
          label="Resultado financeiro"
          icon="trend"
          tone={main.result < 0 ? 'down' : 'up'}
          value={hidden ? 'R$ ' + HIDDEN : signedMoney(main.result)}
          compact={hidden ? undefined : (main.result < 0 ? '−' : '+') + compactMoney(Math.abs(main.result))}
          detail="Rendimento projetado"
        />
        <MetricCard
          label="Patrimônio final"
          icon="analytics"
          value={show(main.final)}
          compact={hidden ? undefined : compactMoney(main.final)}
          detail={`Em ${plural(p.years, 'ano', 'anos')} · cenário base`}
        />
        <MetricCard
          label="Em valores de hoje"
          icon="spark"
          value={show(main.real)}
          compact={hidden ? undefined : compactMoney(main.real)}
          detail="Descontada a inflação"
          hint="Patrimônio final dividido pela inflação acumulada no horizonte."
        />
      </div>

      <section className="wd-card wd-panel-card">
        <div className="wd-card-head">
          <h3>Patrimônio projetado</h3>
          <span>Cenários ilustrativos</span>
        </div>
        <div className="wd-series-legend wd-static-legend">
          {results.map((r) => (
            <span key={r.id}>
              <i style={{ background: r.color }} data-dashed={r.id !== 'base' || undefined} />
              {r.name} ({percent1(Math.max(-0.5, p.rate + r.delta))} a.a.) <b>{hidden ? 'R$ ' + HIDDEN : compactMoney(r.projection.final)}</b>
            </span>
          ))}
        </div>
        <LineChart
          className="wd-chart-lg"
          dates={dates}
          series={series}
          format={(v) => (hidden ? 'R$ ' + HIDDEN : compactMoney(v))}
          axis={(v) => (hidden ? '•••' : axisMoney(v))}
          heading={(i) => (i === 0 ? 'Hoje' : `${monthYear(dates[i])} · mês ${i}`)}
          revealKey={String(p.years)}
          label={`Patrimônio projetado em ${plural(p.years, 'ano', 'anos')}: ${hidden ? 'valores ocultos' : compactMoney(main.final)} no cenário base.`}
        />
        {depleted.length > 0 && (
          <p className="wd-warning" role="status">
            Com fluxo mensal negativo, o patrimônio se esgota{' '}
            {listPt(
              depleted.map(
                (r) => `no cenário ${r.name.toLowerCase()} após ${plural(r.projection.depletedAt ?? 0, 'mês', 'meses')}`,
              ),
            )}
            .
          </p>
        )}
        <p className="wd-footnote">
          Projeção ilustrativa, baseada nas premissas informadas. Não representa promessa ou garantia de rentabilidade.
        </p>
      </section>
    </>
  );
}

