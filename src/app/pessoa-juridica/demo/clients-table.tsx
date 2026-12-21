'use client';

import { useId, useMemo, useRef } from 'react';
import { clients, type Client } from './data';
import { FitValue } from './fit-value';
import { HIDDEN, compactMoney, money, signedPercent, updateStamp } from './format';
import { Icon } from './icons';
import { useDemo, type SortKey } from './state';
import { useSize } from './use-size';

const SORT_LABEL: Record<SortKey, string> = {
  name: 'nome',
  total: 'patrimônio',
  return: 'rentabilidade',
  profile: 'perfil',
  updatedAt: 'atualização',
};
const PROFILE_ORDER = { Conservador: 0, Moderado: 1, Arrojado: 2 } as const;
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Altura de uma linha e do cabeçalho, em `em` (mantidas em sincronia com o CSS). */
const ROW_EM = 2.3;
const HEAD_EM = 1.85; // 2,2em na fonte de 0,82em do cabeçalho, mais a borda

export function ClientsTable({ fixedRows }: { fixedRows?: number }) {
  const { state, dispatch } = useDemo();
  const { query, sort, page } = state.clients;
  const period = state.period;
  const hidden = state.hidden;
  const body = useRef<HTMLDivElement>(null);
  const size = useSize(body);
  const searchId = useId();

  const rows = useMemo(() => {
    const term = normalize(query.trim());
    const filtered = term ? clients.filter((c) => normalize(c.name).includes(term)) : [...clients];
    const value = (c: Client): number | string =>
      sort.key === 'name'
        ? c.name
        : sort.key === 'total'
          ? c.total
          : sort.key === 'return'
            ? c.returns[period]
            : sort.key === 'profile'
              ? PROFILE_ORDER[c.profile]
              : c.updatedAt;
    const factor = sort.direction === 'asc' ? 1 : -1;
    return filtered.sort((a, b) => {
      const va = value(a),
        vb = value(b);
      const order = typeof va === 'string' ? va.localeCompare(vb as string, 'pt-BR') : va - (vb as number);
      return order * factor || a.name.localeCompare(b.name, 'pt-BR');
    });
  }, [query, sort, period]);

  // Quantas linhas cabem no espaço real do card (modo notebook e ampliado).
  const fitted = size
    ? Math.max(3, Math.floor((size.height - HEAD_EM * size.fontSize + 1) / (ROW_EM * size.fontSize)))
    : 5;
  const pageSize = fixedRows ?? fitted;
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * pageSize, current * pageSize + pageSize);
  const first = rows.length ? current * pageSize + 1 : 0;
  const last = Math.min(rows.length, (current + 1) * pageSize);

  const header = (key: SortKey, label: string, className?: string) => (
    <th
      scope="col"
      className={className}
      aria-sort={sort.key === key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      <button type="button" onClick={() => dispatch({ type: 'sort', key })}>
        {label}
        <Icon name="sort" className={sort.key === key ? 'wd-sorted' : undefined} />
      </button>
    </th>
  );

  return (
    <div className="wd-card wd-clients">
      <div className="wd-card-head">
        <h3>
          Clientes <span>{rows.length}</span>
        </h3>
        <label className="wd-search" htmlFor={searchId}>
          <Icon name="search" />
          <input
            id={searchId}
            type="search"
            placeholder="Buscar cliente"
            value={query}
            onChange={(e) => dispatch({ type: 'query', query: e.target.value })}
            autoComplete="off"
          />
        </label>
      </div>
      <div className="wd-table" ref={body} data-fixed={fixedRows ? 'true' : undefined}>
        <table>
          <caption className="wd-sr">
            Clientes ordenados por {SORT_LABEL[sort.key]} (
            {sort.direction === 'asc' ? 'crescente' : 'decrescente'}), página {current + 1} de {pages}
          </caption>
          <thead>
            <tr>
              {header('name', 'Cliente')}
              {header('total', 'Patrimônio', 'wd-num')}
              {header('return', 'Rentab. ' + period, 'wd-num')}
              {header('profile', 'Perfil', 'wd-profile')}
              {header('updatedAt', 'Atualização', 'wd-num wd-updated')}
            </tr>
          </thead>
          <tbody>
            {visible.map((c) => (
              <tr key={c.id} className="wd-client-row" onClick={() => dispatch({ type: 'openClient', clientId: c.id })}>
                <th scope="row">
                  <button
                    type="button"
                    className="wd-row-link"
                    aria-label={`${c.name}: abrir patrimônio`}
                    onClick={(e) => {
                      e.stopPropagation();
                      dispatch({ type: 'openClient', clientId: c.id });
                    }}
                  >
                    <span className="wd-avatar" data-tone={c.id.charCodeAt(c.id.length - 1) % 4}>
                      {c.initials}
                    </span>
                    <span className="wd-name">{c.name}</span>
                  </button>
                </th>
                <td className="wd-num">
                  {hidden ? 'R$ ' + HIDDEN : <FitValue full={money(c.total)} compact={compactMoney(c.total)} />}
                </td>
                <td className="wd-num" data-tone={c.returns[period] < 0 ? 'down' : 'up'}>
                  {signedPercent(c.returns[period])}
                </td>
                <td className="wd-profile">
                  <span data-profile={c.profile}>{c.profile}</span>
                </td>
                <td className="wd-num wd-updated">
                  <time dateTime={c.updatedAt}>{updateStamp(c.updatedAt)}</time>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="wd-empty">Nenhum cliente encontrado para “{query}”.</p>}
      </div>
      <div className="wd-pager">
        <span>
          {first}–{last} de {rows.length}
        </span>
        <div>
          <button
            type="button"
            aria-label="Página anterior"
            disabled={current === 0}
            onClick={() => dispatch({ type: 'page', page: current - 1 })}
          >
            <Icon name="chevronLeft" />
          </button>
          <span aria-live="polite">
            {current + 1}/{pages}
          </span>
          <button
            type="button"
            aria-label="Próxima página"
            disabled={current >= pages - 1}
            onClick={() => dispatch({ type: 'page', page: current + 1 })}
          >
            <Icon name="chevronRight" />
          </button>
        </div>
      </div>
    </div>
  );
}
