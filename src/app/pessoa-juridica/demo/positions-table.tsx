'use client';

import { useMemo, type MouseEvent } from 'react';
import {
  assetById,
  assetClasses,
  clientById,
  clientPositions,
  groupOf,
  holdingReturn,
  institutionById,
  institutionGroups,
  institutions,
  type Position,
} from './data';
import { HIDDEN, millions, money, plural, share, signedPercent } from './format';
import { Icon } from './icons';
import { useDemo, type PositionSortKey, type PositionView } from './state';

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const VIEWS: readonly { id: PositionView; label: string }[] = [
  { id: 'class', label: 'Por classe' },
  { id: 'institution', label: 'Por instituição' },
  { id: 'asset', label: 'Por ativo' },
];
const SORT_LABEL: Record<PositionSortKey, string> = {
  name: 'ativo',
  institution: 'instituição',
  value: 'posição',
  share: 'participação',
  return: 'rentabilidade',
};

type Group = { key: string; name: string; color?: string; rows: Position[]; value: number; ret: number };

export function PositionsTable({
  clientId,
  flow,
  onOpen,
}: {
  clientId: string;
  flow: boolean;
  onOpen: (positionId: string, opener: HTMLElement) => void;
}) {
  const { state, dispatch } = useDemo();
  const { view, query, sort, open, institution, classId, detail } = state.wealth;
  const { period, hidden } = state;
  const client = clientById(clientId);
  const all = clientPositions(clientId);

  const rows = useMemo(() => {
    const term = normalize(query.trim());
    const filtered = all.filter((p) => {
      const asset = assetById(p.assetId);
      return (
        (!institution || groupOf(p.institutionId) === institution) &&
        (!classId || p.classId === classId) &&
        (!term || normalize(asset.name + ' ' + asset.description).includes(term))
      );
    });
    const value = (p: Position): number | string =>
      sort.key === 'name'
        ? assetById(p.assetId).name
        : sort.key === 'institution'
          ? institutionById(p.institutionId).name
          : sort.key === 'return'
            ? p.returns[period]
            : p.value;
    const factor = sort.direction === 'asc' ? 1 : -1;
    return filtered.sort((a, b) => {
      const va = value(a),
        vb = value(b);
      const order = typeof va === 'string' ? va.localeCompare(vb as string, 'pt-BR') : va - (vb as number);
      return order * factor || b.value - a.value;
    });
  }, [all, query, institution, classId, sort, period]);

  const groups = useMemo((): Group[] => {
    if (view === 'asset') return [];
    const keys =
      view === 'class'
        ? assetClasses.map((c) => ({ key: c.id, name: c.name, color: c.color }))
        : institutions.map((x) => ({ key: x.id, name: x.name, color: undefined }));
    const list = keys
      .map((k) => {
        const members = rows.filter((p) => (view === 'class' ? p.classId : p.institutionId) === k.key);
        const total = members.reduce((s, p) => s + p.value, 0);
        const ret = holdingReturn(members, period);
        return { ...k, rows: members, value: total, ret };
      })
      .filter((g) => g.rows.length);
    const factor = sort.direction === 'asc' ? 1 : -1;
    return list.sort((a, b) =>
      sort.key === 'name' || sort.key === 'institution'
        ? a.name.localeCompare(b.name, 'pt-BR') * factor
        : sort.key === 'return'
          ? (a.ret - b.ret) * factor
          : (a.value - b.value) * factor,
    );
  }, [rows, view, sort, period]);

  const filtered = Boolean(institution || classId || query.trim());
  const shownValue = rows.reduce((s, p) => s + p.value, 0);
  const amount = (v: number) => (hidden ? 'R$ ' + HIDDEN : money(v));

  const header = (key: PositionSortKey, label: string, className?: string) => (
    <th
      scope="col"
      className={className}
      aria-sort={sort.key === key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      <button type="button" onClick={() => dispatch({ type: 'positionSort', key })}>
        {label}
        <Icon name="sort" className={sort.key === key ? 'wd-sorted' : undefined} />
      </button>
    </th>
  );

  const open$ = (p: Position) => (e: MouseEvent<HTMLElement>) => {
    const button = (e.currentTarget.closest('tr') ?? e.currentTarget).querySelector('button');
    onOpen(p.id, (button as HTMLElement) ?? e.currentTarget);
  };

  const positionRow = (p: Position, nested: boolean) => {
    const asset = assetById(p.assetId);
    const inst = institutionById(p.institutionId);
    return (
      <tr
        key={p.id}
        className="wd-position-row"
        data-nested={nested || undefined}
        data-active={detail === p.id || undefined}
        onClick={open$(p)}
      >
        <th scope="row">
          <button
            type="button"
            className="wd-asset-link"
            aria-label={`${asset.name}: ver detalhes`}
            onClick={(e) => {
              e.stopPropagation();
              onOpen(p.id, e.currentTarget);
            }}
          >
            <strong>{asset.name}</strong>
            <small>{flow ? inst.name : asset.description}</small>
          </button>
        </th>
        <td className="wd-col-inst">{inst.name}</td>
        <td className="wd-num">{amount(p.value)}</td>
        <td className="wd-num wd-col-share">{share((p.value / client.total) * 100)}</td>
        <td className="wd-num" data-tone={p.returns[period] < 0 ? 'down' : 'up'}>
          {signedPercent(p.returns[period])}
        </td>
      </tr>
    );
  };

  const chips = [
    institution && {
      key: 'inst',
      label: institutionGroups.find((g) => g.id === institution)!.name,
      clear: () => dispatch({ type: 'filterInstitution', institution }),
    },
    classId && {
      key: 'class',
      label: assetClasses.find((c) => c.id === classId)!.name,
      clear: () => dispatch({ type: 'filterClass', classId }),
    },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  return (
    <div className="wd-card wd-positions">
      <div className="wd-positions-bar">
        <h3>Posições</h3>
        <div className="wd-segmented" role="group" aria-label="Visualização das posições">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => dispatch({ type: 'positionView', view: v.id })}
            >
              {v.label}
            </button>
          ))}
        </div>
        <div className="wd-filters" aria-live="polite">
          {chips.map((c) => (
            <button key={c.key} type="button" className="wd-chip" onClick={c.clear} aria-label={`Remover filtro ${c.label}`}>
              {c.label}
              <Icon name="close" />
            </button>
          ))}
          {filtered && (
            <button type="button" className="wd-clear" onClick={() => dispatch({ type: 'clearFilters' })}>
              Limpar filtros
            </button>
          )}
        </div>
        <label className="wd-search">
          <Icon name="search" />
          <input
            type="search"
            placeholder="Buscar ativo"
            aria-label="Buscar ativo"
            autoComplete="off"
            value={query}
            onChange={(e) => dispatch({ type: 'positionQuery', query: e.target.value })}
          />
        </label>
      </div>
      <div className="wd-positions-scroll">
        <table>
          <caption className="wd-sr">
            Posições de {client.name}
            {view === 'class' ? ' agrupadas por classe' : view === 'institution' ? ' agrupadas por instituição' : ''},
            ordenadas por {SORT_LABEL[sort.key]} ({sort.direction === 'asc' ? 'crescente' : 'decrescente'})
          </caption>
          <thead>
            <tr>
              {header('name', 'Ativo', 'wd-col-asset')}
              {header('institution', 'Instituição', 'wd-col-inst')}
              {header('value', 'Posição', 'wd-num')}
              {header('share', 'Particip.', 'wd-num wd-col-share')}
              {header('return', 'Rentab. ' + period, 'wd-num')}
            </tr>
          </thead>
          {view === 'asset' ? (
            <tbody>{rows.map((p) => positionRow(p, false))}</tbody>
          ) : (
            groups.map((g) => {
              const expanded = open.includes(g.key) || Boolean(query.trim());
              return (
                <tbody key={g.key} data-open={expanded || undefined}>
                  <tr className="wd-group-row">
                    <th scope="rowgroup" colSpan={flow ? 1 : 2}>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => dispatch({ type: 'toggleGroup', group: g.key })}
                      >
                        <Icon name="chevronRight" className="wd-group-chevron" />
                        {g.color ? <i style={{ background: g.color }} /> : <Icon name="building" />}
                        <strong>{g.name}</strong>
                        <small>
                          {g.rows.length} {g.rows.length === 1 ? 'ativo' : 'ativos'}
                        </small>
                      </button>
                    </th>
                    <td className="wd-num">{amount(g.value)}</td>
                    <td className="wd-num wd-col-share">{share((g.value / client.total) * 100)}</td>
                    <td className="wd-num" data-tone={g.ret < 0 ? 'down' : 'up'}>
                      {signedPercent(g.ret)}
                    </td>
                  </tr>
                  {expanded && g.rows.map((p) => positionRow(p, true))}
                </tbody>
              );
            })
          )}
        </table>
        {!rows.length && (
          <div className="wd-empty">
            Nenhuma posição encontrada.{' '}
            <button type="button" className="wd-clear" onClick={() => dispatch({ type: 'clearFilters' })}>
              Limpar filtros
            </button>
          </div>
        )}
      </div>
      <p className="wd-positions-foot">
        {filtered ? (
          <>
            {rows.length} de {all.length} posições · {hidden ? 'R$ ' + HIDDEN : millions(shownValue)} (
            {share((shownValue / client.total) * 100)} da carteira)
          </>
        ) : (
          <>
            {plural(all.length, 'posição', 'posições')} · {hidden ? 'R$ ' + HIDDEN : money(client.total)}
          </>
        )}
      </p>
    </div>
  );
}
