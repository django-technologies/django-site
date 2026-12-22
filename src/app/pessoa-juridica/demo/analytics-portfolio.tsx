'use client';

import { allocation, attribution, OFFICE, subjectTotal, type AttributionItem, type SubjectId } from './analytics-data';
import { Choice, periodPhrase } from './controls';
import {
  assetById,
  assetClasses,
  clientPositions,
  institutionById,
  positions,
  type PeriodId,
  type Position,
} from './data';
import { HIDDEN, compactMoney, money, percent1, share, signedMoney, signedPercent, signedPp } from './format';
import { Icon } from './icons';
import { MetricCard } from './metric-card';
import { useDemo, type AllocationDimension } from './state';

const INSTITUTION_COLORS = ['#0f3d2e', '#2f9e44', '#1f6f78', '#8fcf7e', '#5b9aa0', '#c08a2b', '#a8b0aa'];
const ASSET_COLORS = ['#0f3d2e', '#2f9e44', '#1f6f78', '#8fcf7e', '#5b9aa0', '#c08a2b', '#8b6fb5', '#a8b0aa'];
const classOf = (id: string) => assetClasses.find((c) => c.id === id)!;

const subjectPositions = (subject: SubjectId): readonly Position[] =>
  subject === OFFICE ? positions : clientPositions(subject);

type Row = { id: string; name: string; color: string; value: number; actual: number; reference?: number; diff?: number };

function groupBy(list: readonly Position[], key: (p: Position) => string) {
  const map = new Map<string, Position[]>();
  for (const p of list) map.set(key(p), [...(map.get(key(p)) ?? []), p]);
  return map;
}

function dimensionRows(subject: SubjectId, dimension: AllocationDimension): Row[] {
  const total = subjectTotal(subject);
  if (dimension === 'class') return allocation(subject).rows.filter((r) => r.value > 0 || r.reference > 0);
  const own = subjectPositions(subject);
  if (dimension === 'institution')
    return [...groupBy(own, (p) => p.institutionId)]
      .map(([id, list]) => ({ id, value: list.reduce((s, p) => s + p.value, 0) }))
      .sort((a, b) => b.value - a.value)
      .map((x, i) => ({
        id: x.id,
        name: institutionById(x.id as Position['institutionId']).name,
        color: INSTITUTION_COLORS[i % INSTITUTION_COLORS.length],
        value: x.value,
        actual: (x.value / total) * 100,
      }));
  const byAsset = [...groupBy(own, (p) => p.assetId)]
    .map(([id, list]) => ({ id, value: list.reduce((s, p) => s + p.value, 0) }))
    .sort((a, b) => b.value - a.value);
  const top = byAsset.slice(0, 7).map((x, i) => ({
    id: x.id,
    name: assetById(x.id).name,
    color: ASSET_COLORS[i],
    value: x.value,
    actual: (x.value / total) * 100,
  }));
  const rest = byAsset.slice(7);
  if (rest.length) {
    const value = rest.reduce((s, x) => s + x.value, 0);
    top.push({ id: 'rest', name: `Demais ativos (${rest.length})`, color: ASSET_COLORS[7], value, actual: (value / total) * 100 });
  }
  return top;
}

/** Composição de uma categoria (ativos de uma classe/instituição ou instituições de um ativo). */
function composition(subject: SubjectId, dimension: AllocationDimension, id: string) {
  const own = subjectPositions(subject);
  let members: Position[];
  let key: (p: Position) => string;
  let name: (k: string) => string;
  if (dimension === 'class') {
    members = own.filter((p) => p.classId === id);
    key = (p) => p.assetId;
    name = (k) => assetById(k).name;
  } else if (dimension === 'institution') {
    members = own.filter((p) => p.institutionId === id);
    key = (p) => p.assetId;
    name = (k) => assetById(k).name;
  } else if (id === 'rest') {
    const top = new Set(dimensionRows(subject, 'asset').map((r) => r.id));
    members = own.filter((p) => !top.has(p.assetId));
    key = (p) => p.assetId;
    name = (k) => assetById(k).name;
  } else {
    members = own.filter((p) => p.assetId === id);
    key = (p) => p.institutionId;
    name = (k) => institutionById(k as Position['institutionId']).name;
  }
  const total = members.reduce((s, p) => s + p.value, 0);
  const items = [...groupBy(members, key)]
    .map(([k, list]) => ({ id: k, name: name(k), value: list.reduce((s, p) => s + p.value, 0), count: list.length }))
    .sort((a, b) => b.value - a.value);
  return { items, total };
}

/* ------------------------------------------------------------------------------------------------
   Alocação
   ---------------------------------------------------------------------------------------------- */

export function AllocationTab({ subject, hidden, flow }: { subject: SubjectId; hidden: boolean; flow: boolean }) {
  const { state, dispatch } = useDemo();
  const { dimension, focus } = state.analytics;
  const info = allocation(subject);
  const rows = dimensionRows(subject, dimension);
  const max = Math.max(...rows.flatMap((r) => [r.actual, r.reference ?? 0]));
  const scale = Math.max(10, Math.ceil(max / 10) * 10);
  const focused = rows.find((r) => r.id === focus) ?? null;
  const detail = focused ? composition(subject, dimension, focused.id) : null;
  const profile = info.profile ?? 'ponderado pelos perfis dos clientes';
  const label = dimension === 'class' ? 'Classe' : dimension === 'institution' ? 'Instituição' : 'Ativo';
  const value = (v: number) => (hidden ? 'R$ ' + HIDDEN : flow ? compactMoney(v) : money(v));

  return (
    <>
      <div className="wd-metrics wd-metrics-4">
        <MetricCard label="Classes de ativo" icon="layers" value={info.classes} detail={`de ${assetClasses.length} classes possíveis`} />
        <MetricCard
          label="Maior concentração"
          icon="wallet"
          value={share(Math.round(info.largest.share * 10) / 10)}
          detail={info.largest.name}
          hint="Participação do maior ativo no patrimônio da carteira."
        />
        <MetricCard
          label="Desvio de alocação"
          icon="analytics"
          value={percent1(info.deviation / 100).replace(/%/g, ' p.p.')}
          detail="Em relação à referência ilustrativa"
          hint="Metade da soma das diferenças absolutas entre a alocação atual e a referência, por classe: quanto da carteira estaria em classes diferentes."
        />
        <MetricCard label="Instituições" icon="building" value={info.institutions} detail="Com posições registradas" />
      </div>

      <section className="wd-card wd-panel-card">
        <div className="wd-card-head wd-card-head-wrap">
          <h3>
            Alocação atual{dimension === 'class' && <span>× referência ilustrativa</span>}
          </h3>
          <Choice
            label="Dimensão"
            options={[
              { id: 'class', label: 'Classes' },
              { id: 'institution', label: 'Instituições' },
              { id: 'asset', label: 'Ativos' },
            ]}
            value={dimension}
            onChange={(d) => dispatch({ type: 'analytics', patch: { dimension: d, focus: null } })}
          />
        </div>
        {dimension === 'class' && (
          <p className="wd-chart-caption">
            Referência: cenário ilustrativo para o perfil {profile}. Serve como comparação e não constitui recomendação
            de investimento.
          </p>
        )}
        <div className="wd-alloc-layout" data-detail={detail ? '' : undefined}>
          <div className="wd-pairs" role="group" aria-label={`Alocação por ${label.toLowerCase()}`}>
            {dimension === 'class' && (
              <div className="wd-pairs-key" aria-hidden="true">
                <span>
                  <i /> Atual
                </span>
                <span>
                  <i data-ref="" /> Referência
                </span>
              </div>
            )}
            {rows.map((r) => (
              <button
                key={r.id}
                type="button"
                className="wd-pair"
                aria-pressed={focus === r.id}
                data-dim={focus && focus !== r.id ? '' : undefined}
                onClick={() => dispatch({ type: 'analytics', patch: { focus: focus === r.id ? null : r.id } })}
                aria-label={`${r.name}: ${share(round1(r.actual))}${r.reference !== undefined ? `, referência ${share(round1(r.reference))}` : ''}. Ver composição.`}
              >
                <span className="wd-pair-name">
                  <i style={{ background: r.color }} />
                  {r.name}
                </span>
                <span className="wd-pair-bars">
                  <span className="wd-pair-track">
                    <i style={{ width: `${(r.actual / scale) * 100}%`, background: r.color }} />
                  </span>
                  {r.reference !== undefined && (
                    <span className="wd-pair-track" data-ref="">
                      <i style={{ width: `${(r.reference / scale) * 100}%` }} />
                    </span>
                  )}
                </span>
                <span className="wd-pair-values">
                  <b>{share(round1(r.actual))}</b>
                  {r.reference !== undefined && <small>{share(round1(r.reference))}</small>}
                </span>
              </button>
            ))}
          </div>
          {detail && focused && (
            <aside className="wd-compo" aria-label={`Composição de ${focused.name}`}>
              <div className="wd-compo-head">
                <span>
                  <small>Composição</small>
                  <strong>{focused.name}</strong>
                </span>
                <button
                  type="button"
                  className="wd-ghost"
                  aria-label="Fechar composição"
                  onClick={() => dispatch({ type: 'analytics', patch: { focus: null } })}
                >
                  <Icon name="close" />
                </button>
              </div>
              <ul>
                {detail.items.map((it) => (
                  <li key={it.id}>
                    <span>{it.name}</span>
                    <b>{share(round1((it.value / detail.total) * 100))}</b>
                    <small>{hidden ? 'R$ ' + HIDDEN : compactMoney(it.value)}</small>
                    <span className="wd-compo-bar" aria-hidden="true">
                      <i style={{ width: `${(it.value / detail.items[0].value) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
              <p>
                Total {value(detail.total)} · {detail.items.length} {dimension === 'asset' && focused.id !== 'rest' ? 'instituições' : 'ativos'}
              </p>
            </aside>
          )}
        </div>
      </section>

      <section className="wd-card wd-panel-card wd-plain-table">
        <div className="wd-table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">{label}</th>
                <th scope="col" className="wd-num">
                  Atual
                </th>
                {dimension === 'class' && (
                  <>
                    <th scope="col" className="wd-num">
                      Referência
                    </th>
                    <th scope="col" className="wd-num">
                      Diferença
                    </th>
                  </>
                )}
                <th scope="col" className="wd-num">
                  Valor financeiro
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} data-active={focus === r.id ? '' : undefined}>
                  <th scope="row">
                    <button
                      type="button"
                      className="wd-cell-link"
                      onClick={() => dispatch({ type: 'analytics', patch: { focus: focus === r.id ? null : r.id } })}
                    >
                      <i style={{ background: r.color }} />
                      {r.name}
                    </button>
                  </th>
                  <td className="wd-num">{share(round1(r.actual))}</td>
                  {dimension === 'class' && (
                    <>
                      <td className="wd-num">{share(round1(r.reference ?? 0))}</td>
                      <td className="wd-num">
                        {signedPp(r.diff ?? 0)}
                      </td>
                    </>
                  )}
                  <td className="wd-num">{value(r.value)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td className="wd-num">100%</td>
                {dimension === 'class' && (
                  <>
                    <td className="wd-num">100%</td>
                    <td className="wd-num" title="Desvio de alocação: metade da soma das diferenças absolutas">
                      {percent1(info.deviation / 100).replace(/%/g, ' p.p.')}
                    </td>
                  </>
                )}
                <td className="wd-num">{value(subjectTotal(subject))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        {flow && <p className="wd-footnote">Toque em uma linha para ver a composição.</p>}
      </section>
    </>
  );
}

const round1 = (v: number) => Math.round(v * 10) / 10;

/* ------------------------------------------------------------------------------------------------
   Atribuição de performance
   ---------------------------------------------------------------------------------------------- */

export function AttributionTab({
  subject,
  period,
  hidden,
  flow,
}: {
  subject: SubjectId;
  period: PeriodId;
  hidden: boolean;
  flow: boolean;
}) {
  const { state, dispatch } = useDemo();
  const mode = state.analytics.attribution;
  const at = attribution(subject, period);
  const items = mode === 'class' ? at.classes : at.assets;
  const sorted = [...at.assets].sort((a, b) => b.contribution - a.contribution);
  const positive = sorted.filter((a) => a.contribution > 0).slice(0, 5);
  const negative = sorted.filter((a) => a.contribution < 0).reverse().slice(0, 5);
  const money2 = (v: number) => (hidden ? 'R$ ' + HIDDEN : signedMoney(v));

  return (
    <>
      <section className="wd-card wd-panel-card">
        <div className="wd-card-head wd-card-head-wrap">
          <h3>
            Quais investimentos explicam o resultado da carteira?<span>{periodPhrase(period)}</span>
          </h3>
        </div>
        <p className="wd-chart-caption">
          Contribuição de cada classe para a rentabilidade de <strong>{signedPercent(at.total)}</strong>, em pontos
          percentuais. Contribuição = peso inicial × rentabilidade do item; a soma das contribuições reconcilia com o
          total.
        </p>
        <Waterfall classes={at.classes} flows={at.flows} total={at.total} />
      </section>

      <div className="wd-rankings">
        <Ranking title="Maiores contribuições positivas" items={positive} hidden={hidden} empty="Nenhum ativo com contribuição positiva no período." />
        <Ranking title="Maiores contribuições negativas" items={negative} hidden={hidden} empty="Nenhum ativo com contribuição negativa no período." />
      </div>

      <section className="wd-card wd-panel-card wd-plain-table">
        <div className="wd-card-head wd-card-head-wrap">
          <h3>Detalhamento da atribuição</h3>
          <Choice
            label="Detalhar por"
            options={[
              { id: 'class', label: 'Classes' },
              { id: 'asset', label: 'Ativos' },
            ]}
            value={mode}
            onChange={(attributionMode) => dispatch({ type: 'analytics', patch: { attribution: attributionMode } })}
          />
        </div>
        <div className="wd-table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">{mode === 'class' ? 'Classe' : 'Ativo'}</th>
                <th scope="col" className="wd-num" title="Participação no patrimônio no início do período">
                  Peso inicial
                </th>
                <th scope="col" className="wd-num">
                  Rentabilidade
                </th>
                <th scope="col" className="wd-num" title="Peso inicial × rentabilidade">
                  Contribuição
                </th>
                {!flow && (
                  <th scope="col" className="wd-num">
                    Resultado financeiro
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  <th scope="row">
                    <span className="wd-attr-name">
                      <i style={{ background: classOf(it.classId).color }} />
                      <span>
                        {it.name}
                        <small>{mode === 'class' ? it.detail : `${classOf(it.classId).name} · ${it.detail}`}</small>
                      </span>
                    </span>
                  </th>
                  <td className="wd-num">{percent1(it.weight)}</td>
                  <td className="wd-num" data-tone={it.return < 0 ? 'down' : undefined}>
                    {signedPercent(it.return)}
                  </td>
                  <td className="wd-num" data-tone={it.contribution < 0 ? 'down' : 'up'}>
                    {signedPp(it.contribution * 100)}
                    {flow && <small className="wd-cell-sub">{hidden ? 'R$ ' + HIDDEN : (it.result < 0 ? '−' : '+') + compactMoney(Math.abs(it.result))}</small>}
                  </td>
                  {!flow && <td className="wd-num">{money2(it.result)}</td>}
                </tr>
              ))}
              {subject === OFFICE && (
                <tr className="wd-attr-flows">
                  <th scope="row">
                    <span className="wd-attr-name">
                      <i />
                      <span>
                        Movimentações e cotização
                        <small>Efeito de aportes e resgates na rentabilidade por cotas</small>
                      </span>
                    </span>
                  </th>
                  <td className="wd-num">—</td>
                  <td className="wd-num">—</td>
                  <td className="wd-num">{signedPp(at.flows * 100)}</td>
                  {!flow && <td className="wd-num">—</td>}
                </tr>
              )}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total da carteira</th>
                <td className="wd-num">100%</td>
                <td className="wd-num">{signedPercent(at.total)}</td>
                <td className="wd-num">
                  {signedPp(at.total * 100)}
                  {flow && <small className="wd-cell-sub">{hidden ? 'R$ ' + HIDDEN : (at.result < 0 ? '−' : '+') + compactMoney(Math.abs(at.result))}</small>}
                </td>
                {!flow && <td className="wd-num">{money2(at.result)}</td>}
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </>
  );
}

function Ranking({ title, items, hidden, empty }: { title: string; items: AttributionItem[]; hidden: boolean; empty: string }) {
  const max = Math.max(1e-9, ...items.map((i) => Math.abs(i.contribution)));
  return (
    <section className="wd-card wd-panel-card wd-ranking">
      <div className="wd-card-head">
        <h3>{title}</h3>
      </div>
      {items.length ? (
        <ol>
          {items.map((it) => (
            <li key={it.id}>
              <span className="wd-rank-name">
                {it.name}
                <small>
                  {classOf(it.classId).name} · {signedPercent(it.return)}
                </small>
              </span>
              <span className="wd-rank-bar" aria-hidden="true">
                <i
                  data-tone={it.contribution < 0 ? 'down' : 'up'}
                  style={{ width: `${(Math.abs(it.contribution) / max) * 100}%` }}
                />
              </span>
              <span className="wd-rank-value">
                <b data-tone={it.contribution < 0 ? 'down' : 'up'}>{signedPp(it.contribution * 100)}</b>
                <small>{hidden ? 'R$ ' + HIDDEN : (it.result < 0 ? '−' : '+') + compactMoney(Math.abs(it.result))}</small>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="wd-empty">{empty}</p>
      )}
    </section>
  );
}

function Waterfall({ classes, flows, total }: { classes: AttributionItem[]; flows: number; total: number }) {
  const steps = [
    ...classes.map((c) => ({ id: c.id, name: c.name, value: c.contribution * 100, color: classOf(c.classId).color })),
    ...(Math.abs(flows) > 1e-9 ? [{ id: 'flows', name: 'Movimentações', value: flows * 100, color: '#a8b0aa' }] : []),
  ];
  let running = 0;
  const bars = steps.map((s) => {
    const from = running;
    running += s.value;
    return { ...s, from, to: running };
  });
  const totalPp = total * 100;
  const all = [0, totalPp, ...bars.flatMap((b) => [b.from, b.to])];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const span = hi - lo || 1;
  const pos = (v: number) => ((v - lo) / span) * 100;
  return (
    <div className="wd-waterfall" role="img" aria-label={`Atribuição por classe: ${bars.map((b) => `${b.name} ${signedPp(b.value)}`).join(', ')}; total ${signedPp(totalPp)}.`}>
      <div className="wd-wf-plot">
        <span className="wd-wf-zero" style={{ bottom: `${pos(0)}%` }} />
        {[...bars, { id: 'total', name: 'Total', value: totalPp, from: 0, to: totalPp, color: '#082418' }].map((b) => {
          const bottom = pos(Math.min(b.from, b.to));
          const height = Math.max(0.6, pos(Math.max(b.from, b.to)) - bottom);
          return (
            <div key={b.id} className="wd-wf-col" data-total={b.id === 'total' ? '' : undefined} title={`${b.name}: ${signedPp(b.value)}`}>
              <span
                className="wd-wf-bar"
                data-tone={b.value < 0 ? 'down' : undefined}
                style={{ bottom: `${bottom}%`, height: `${height}%`, background: b.value < 0 ? undefined : b.color }}
              />
              <b style={{ bottom: `calc(${bottom + height}% + 0.25em)` }}>{signedPp(b.value).replace(' p.p.', '')}</b>
            </div>
          );
        })}
      </div>
      <div className="wd-wf-labels" aria-hidden="true">
        {bars.map((b) => (
          <span key={b.id}>{b.name}</span>
        ))}
        <span>Total</span>
      </div>
    </div>
  );
}
