'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Choice, PageControls, PageHead, Tabs } from './controls';
import { count, plural, readableDate, signedPercent } from './format';
import { Icon } from './icons';
import { LineChart, type ChartSeries } from './line-chart';
import { MetricCard } from './metric-card';
import {
  ASSET_TYPES,
  CASES,
  CLASSIFICATIONS,
  EVIDENCE_LABEL,
  MARKETS,
  REPORT_DAYS,
  classificationLabel,
  monitorStats,
  seriesChange,
  type MonitorCase,
} from './monitor-data';
import { useDemo, type MonitorState, type MonitorTab } from './state';

const TABS: readonly { id: MonitorTab; label: string }[] = [
  { id: 'market', label: 'Monitor de mercado' },
  { id: 'report', label: 'Relatório diário' },
  { id: 'method', label: 'Metodologia' },
];
const ROLE_COLOR = { asset: '#2f9e44', control: '#8b948f', peer: '#1f6f78' } as const;
const ROLE_LABEL = { asset: 'Ativo', control: 'Grupo de controle', peer: 'Concorrentes afetados' } as const;
const marketLabel = (id: string) => MARKETS.find((m) => m.id === id)!.label;
const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

function filterCases(m: MonitorState) {
  const term = normalize(m.query.trim());
  return CASES.filter(
    (c) =>
      (m.market === 'all' || c.market === m.market) &&
      (m.assetClass === 'all' || c.type === m.assetClass) &&
      (m.reaction === 'all' || c.classification === m.reaction) &&
      (m.date === 'all' || c.date === m.date) &&
      (!term || normalize(`${c.asset} ${c.headline} ${c.topic} ${c.assetNote}`).includes(term)),
  ).sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
}

/** Funcionalidade Monitor IA: central de inteligência de mercado (não executa ordens). */
export function MonitorView() {
  const { state, dispatch } = useDemo();
  const m = state.monitor;
  const open = m.caseId ? CASES.find((c) => c.id === m.caseId) : undefined;

  return (
    <div className="wd-page wd-monitor">
      <PageHead title="Monitor IA" description="Acompanhe acontecimentos de mercado e investigue possíveis distorções de preço.">
        <PageControls periods={false} money={false} />
      </PageHead>
      <div className="wd-subject wd-subject-tabs">
        <Tabs
          tabs={TABS}
          value={m.tab}
          onChange={(tab) => dispatch({ type: 'monitor', patch: { tab } })}
          label="Monitor IA"
          idPrefix="wd-monitor"
        />
      </div>
      <div
        className="wd-tab-panel"
        role="tabpanel"
        id="wd-monitor-panel"
        aria-labelledby={`wd-monitor-tab-${m.tab}`}
        key={m.tab + (open ? open.id : '')}
      >
        {m.tab === 'market' && (open ? <CaseDetail item={open} /> : <MarketList />)}
        {m.tab === 'report' && <DailyReport />}
        {m.tab === 'method' && <Methodology />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
   Monitor de mercado
   ---------------------------------------------------------------------------------------------- */

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { id: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="wd-select">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon name="chevronDown" />
    </label>
  );
}

function Evidence({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className="wd-evidence" title={`Força da evidência: ${EVIDENCE_LABEL[level].toLowerCase()}`}>
      <span aria-hidden="true">
        {[1, 2, 3].map((k) => (
          <i key={k} data-on={k <= level || undefined} />
        ))}
      </span>
      {EVIDENCE_LABEL[level]}
    </span>
  );
}

function Reaction({ id }: { id: MonitorCase['classification'] }) {
  return (
    <span className="wd-reaction" data-kind={id}>
      {classificationLabel(id)}
    </span>
  );
}

function MarketList() {
  const { state, dispatch } = useDemo();
  const m = state.monitor;
  const list = filterCases(m);
  const stats = monitorStats(m.date);
  const filtered = m.market !== 'all' || m.assetClass !== 'all' || m.reaction !== 'all' || m.date !== 'all' || m.query;
  const set = (patch: Partial<MonitorState>) => dispatch({ type: 'monitor', patch });

  return (
    <>
      <div className="wd-metrics wd-metrics-4">
        <MetricCard
          label="Notícias analisadas"
          icon="layers"
          value={count(stats.news)}
          detail={m.date === 'all' ? `${REPORT_DAYS.length} pregões` : readableDate(m.date)}
          hint="Notícias coletadas e classificadas por relevância econômica."
        />
        <MetricCard
          label="Hipóteses formuladas"
          icon="spark"
          value={count(stats.hypotheses)}
          detail="Casos + hipóteses descartadas"
          hint="Hipóteses econômicas sobre o impacto esperado de cada notícia relevante."
        />
        <MetricCard
          label="Casos em análise"
          icon="analytics"
          value={count(stats.cases)}
          detail={plural(stats.distortions, 'possível distorção', 'possíveis distorções')}
          hint="Hipóteses que resistiram à avaliação e merecem análise do profissional."
        />
        <MetricCard
          label="Hipóteses descartadas"
          icon="close"
          value={count(stats.discarded)}
          detail="Com motivo registrado"
          hint="Hipóteses que não se sustentaram na avaliação da reação do mercado."
        />
      </div>

      <section className="wd-card wd-panel-card">
        <div className="wd-monitor-filters">
          <label className="wd-search">
            <Icon name="search" />
            <span className="wd-sr">Buscar casos</span>
            <input
              type="search"
              placeholder="Buscar ativo, tema ou notícia"
              value={m.query}
              onChange={(e) => set({ query: e.target.value })}
            />
          </label>
          <Select
            label="Mercado"
            value={m.market}
            onChange={(market) => set({ market })}
            options={[{ id: 'all', label: 'Todos' }, ...MARKETS]}
          />
          <Select
            label="Classe"
            value={m.assetClass}
            onChange={(assetClass) => set({ assetClass })}
            options={[{ id: 'all', label: 'Todas' }, ...ASSET_TYPES.map((t) => ({ id: t, label: t }))]}
          />
          <Select
            label="Reação"
            value={m.reaction}
            onChange={(reaction) => set({ reaction })}
            options={[{ id: 'all', label: 'Todas' }, ...CLASSIFICATIONS]}
          />
          <Select
            label="Data"
            value={m.date}
            onChange={(date) => set({ date })}
            options={[{ id: 'all', label: 'Todas' }, ...REPORT_DAYS.map((d) => ({ id: d.date, label: readableDate(d.date) }))]}
          />
          {filtered && (
            <button
              type="button"
              className="wd-clear"
              onClick={() => set({ market: 'all', assetClass: 'all', reaction: 'all', date: 'all', query: '' })}
            >
              Limpar filtros
            </button>
          )}
        </div>
        {list.length ? (
          <ul className="wd-cases" aria-label="Casos identificados">
            {list.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className="wd-case"
                  onClick={() => set({ caseId: c.id })}
                  aria-label={`Investigar: ${c.headline}`}
                >
                  <span className="wd-case-time">
                    <b>{c.time}</b>
                    <small>{shortDate(c.date)}</small>
                  </span>
                  <span className="wd-case-main">
                    <span className="wd-case-asset">
                      <strong>{c.asset}</strong>
                      <span className="wd-market">{marketLabel(c.market)}</span>
                      <span className="wd-market">{c.topic}</span>
                    </span>
                    <span className="wd-case-headline">{c.headline}</span>
                  </span>
                  <span className="wd-case-change">
                    <b>{signedPercent(c.change)}</b>
                    <small>desde a divulgação</small>
                  </span>
                  <span className="wd-case-class">
                    <Reaction id={c.classification} />
                    <Evidence level={c.evidence} />
                  </span>
                  <Icon name="chevronRight" className="wd-case-go" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="wd-empty">Nenhum caso corresponde aos filtros selecionados.</p>
        )}
        <p className="wd-footnote">
          Empresas, fundos e notícias fictícios. O Monitor IA aponta hipóteses para análise do profissional e não
          executa nem recomenda ordens.
        </p>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------------------------------------
   Investigação do caso
   ---------------------------------------------------------------------------------------------- */

function RangeBar({ item }: { item: MonitorCase }) {
  const [lo, hi] = item.expected;
  const min = Math.min(lo, item.change, 0);
  const max = Math.max(hi, item.change, 0);
  const pad = (max - min) * 0.12;
  const a = min - pad,
    b = max + pad;
  const x = (v: number) => ((v - a) / (b - a)) * 100;
  return (
    <div className="wd-range" role="img" aria-label={`Faixa estimada de ${signedPercent(lo)} a ${signedPercent(hi)}; reação observada ${signedPercent(item.change)}.`}>
      <div className="wd-range-track">
        <span className="wd-range-zero" style={{ left: `${x(0)}%` }} />
        <span className="wd-range-band" style={{ left: `${x(lo)}%`, width: `${x(hi) - x(lo)}%` }} />
        <span className="wd-range-dot" data-kind={item.classification} style={{ left: `${x(item.change)}%` }} />
      </div>
      <div className="wd-range-legend">
        <span>
          <i className="wd-range-key-band" /> Faixa estimada {signedPercent(lo)} a {signedPercent(hi)}
        </span>
        <span>
          <i className="wd-range-key-dot" data-kind={item.classification} /> Observada {signedPercent(item.change)}
        </span>
      </div>
    </div>
  );
}

function CaseDetail({ item }: { item: MonitorCase }) {
  const { state, dispatch } = useDemo();
  const list = filterCases(state.monitor);
  const scope = list.some((c) => c.id === item.id) ? list : CASES;
  const index = scope.findIndex((c) => c.id === item.id);
  const head = useRef<HTMLHeadingElement>(null);
  const go = (caseId: string | null) => dispatch({ type: 'monitor', patch: { caseId } });

  useEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, [item.id]);

  const series = useMemo<ChartSeries[]>(
    () =>
      item.series.map((s) => {
        const ref = s.values[item.newsIndex - 1];
        return {
          id: s.id,
          name: s.name,
          color: ROLE_COLOR[s.role],
          values: s.values.map((v) => v / ref - 1),
          emphasis: s.role === 'asset',
          dashed: s.role === 'control',
        };
      }),
    [item],
  );
  const ticks = useMemo(
    () => (width: number) => {
      const every = width < 420 ? 8 : 4;
      return item.labels
        .map((l, i) => [i, i % 16 === 0 ? l.replace(' ', ' · ') : l.slice(6)] as [number, string])
        .filter(([i]) => i % every === 0);
    },
    [item],
  );

  return (
    <article className="wd-case-detail" aria-labelledby="wd-case-title">
      <nav className="wd-case-nav" aria-label="Navegação entre casos">
        <button type="button" className="wd-back" onClick={() => go(null)}>
          <Icon name="chevronLeft" />
          Voltar aos casos
        </button>
        <span>
          Caso {index + 1} de {scope.length}
        </span>
        <span className="wd-case-steps">
          <button
            type="button"
            className="wd-ghost"
            aria-label="Caso anterior"
            disabled={index <= 0}
            onClick={() => go(scope[index - 1].id)}
          >
            <Icon name="chevronLeft" />
          </button>
          <button
            type="button"
            className="wd-ghost"
            aria-label="Próximo caso"
            disabled={index >= scope.length - 1}
            onClick={() => go(scope[index + 1].id)}
          >
            <Icon name="chevronRight" />
          </button>
        </span>
      </nav>

      <header className="wd-card wd-case-head">
        <div>
          <span className="wd-case-meta">
            {readableDate(item.date)} · {item.time}
            {item.afterHours ? ' · fora do pregão' : ''} · {marketLabel(item.market)} · {item.type}
          </span>
          <h3 id="wd-case-title" ref={head} tabIndex={-1}>
            {item.asset}
          </h3>
          <p>{item.assetNote}</p>
        </div>
        <div className="wd-case-badges">
          <Reaction id={item.classification} />
          <Evidence level={item.evidence} />
          <strong data-tone={item.change < 0 ? 'down' : 'up'}>{item.changeLabel ?? signedPercent(item.change)}</strong>
        </div>
      </header>

      <div className="wd-case-grid">
        <section className="wd-card wd-step-card">
          <h4>
            <span>1</span>Acontecimento
          </h4>
          <strong className="wd-case-news">{item.headline}</strong>
          <p>{item.event}</p>
        </section>
        <section className="wd-card wd-step-card">
          <h4>
            <span>2</span>Hipótese econômica
          </h4>
          <p>{item.hypothesis}</p>
          <RangeBar item={item} />
        </section>

        <section className="wd-card wd-step-card wd-span-2">
          <h4>
            <span>3</span>Reação observada
            <small>Variação desde a barra anterior à divulgação, em intervalos de 30 minutos</small>
          </h4>
          <div className="wd-series-legend wd-static-legend">
            {item.series.map((s) => (
              <span key={s.id}>
                <i style={{ background: ROLE_COLOR[s.role] }} data-dashed={s.role === 'control' || undefined} />
                {ROLE_LABEL[s.role]}: {s.name} <b>{signedPercent(seriesChange(item, s))}</b>
              </span>
            ))}
          </div>
          <LineChart
            className="wd-chart-md"
            dates={item.labels}
            series={series}
            format={signedPercent}
            axis={(v) => signedPercent(v).replace(/,\d\d%/, '%').replace(/^\+0%$/, '0%')}
            zero
            heading={(i) => item.labels[i].replace(' ', ' · ')}
            ticks={ticks}
            markers={[{ index: item.newsIndex, label: item.afterHours ? 'Notícia (fora do pregão)' : 'Notícia ' + item.time }]}
            revealKey={item.id}
            label={`Reação de ${item.asset} à notícia, comparada ao grupo de controle e aos concorrentes.`}
          />
        </section>

        <section className="wd-card wd-step-card">
          <h4>
            <span>4</span>Fatores de mercado
          </h4>
          <table className="wd-factors">
            <tbody>
              {item.factors.map((f) => (
                <tr key={f.name}>
                  <th scope="row">{f.name}</th>
                  <td>{f.change}</td>
                  <td>{f.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="wd-card wd-step-card">
          <h4>
            <span>5</span>Avaliação da IA
          </h4>
          <dl className="wd-assessment">
            <div>
              <dt>Fatos</dt>
              {item.facts.map((t) => (
                <dd key={t}>{t}</dd>
              ))}
            </div>
            <div>
              <dt>Hipóteses</dt>
              {item.hypotheses.map((t) => (
                <dd key={t}>{t}</dd>
              ))}
            </div>
            <div>
              <dt>Interpretações</dt>
              {item.interpretations.map((t) => (
                <dd key={t}>{t}</dd>
              ))}
            </div>
          </dl>
        </section>

        <section className="wd-card wd-step-card">
          <h4>
            <span>6</span>Pontos de atenção
          </h4>
          <ul className="wd-attention">
            {item.attention.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
        <section className="wd-card wd-step-card wd-conclusion">
          <h4>
            <span>7</span>Conclusão
          </h4>
          <p>{item.conclusion}</p>
          <small>
            O Monitor IA não executa operações e não emite recomendações individuais: a decisão é sempre do
            profissional.
          </small>
        </section>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------------------------------------
   Relatório diário
   ---------------------------------------------------------------------------------------------- */

const LIMITATIONS = [
  'As hipóteses usam sensibilidades históricas que mudam ao longo do tempo.',
  'Notícias divulgadas fora do pregão concentram a reação no leilão de abertura, o que dificulta a comparação.',
  'Ativos de baixa liquidez podem apresentar variações sem relação com a notícia.',
  'A base de notícias e preços é mantida por 14 dias: o monitor não forma um arquivo histórico permanente.',
  'Os casos apontam possíveis distorções para análise; não constituem recomendação de investimento.',
];

function ReportBody({
  date,
  open,
  onToggle,
  onInvestigate,
  print,
}: {
  date: string;
  open: readonly string[];
  onToggle?: (id: string) => void;
  onInvestigate?: (id: string) => void;
  print?: boolean;
}) {
  const day = REPORT_DAYS.find((d) => d.date === date)!;
  const cases = CASES.filter((c) => c.date === date);
  const stats = monitorStats(date);
  return (
    <>
      <section className="wd-report-block">
        <h4>Resumo executivo</h4>
        <p>{day.summary}</p>
        <ul className="wd-report-stats">
          <li>
            <b>{count(stats.news)}</b> {stats.news === 1 ? 'notícia analisada' : 'notícias analisadas'}
          </li>
          <li>
            <b>{count(stats.hypotheses)}</b> {stats.hypotheses === 1 ? 'hipótese formulada' : 'hipóteses formuladas'}
          </li>
          <li>
            <b>{count(stats.cases)}</b> {stats.cases === 1 ? 'caso' : 'casos'}
          </li>
          <li>
            <b>{count(stats.discarded)}</b> {stats.discarded === 1 ? 'hipótese descartada' : 'hipóteses descartadas'}
          </li>
        </ul>
      </section>
      <section className="wd-report-block">
        <h4>Principais acontecimentos</h4>
        <ul className="wd-timeline">
          {[...day.events]
            .sort((a, b) => a.time.localeCompare(b.time))
            .map((e) => (
              <li key={e.time + e.text}>
                <b>{e.time}</b>
                <span>{e.text}</span>
              </li>
            ))}
        </ul>
      </section>
      <section className="wd-report-block">
        <h4>Casos identificados</h4>
        <ul className="wd-report-cases">
          {cases.map((c) => {
            const expanded = print || open.includes(c.id);
            return (
              <li key={c.id} data-open={expanded || undefined}>
                {print ? (
                  <div className="wd-report-case-head">
                    <strong>{c.asset}</strong> · {c.time} · {classificationLabel(c.classification)} · {signedPercent(c.change)}
                  </div>
                ) : (
                  <button
                    type="button"
                    className="wd-report-case-head"
                    aria-expanded={expanded}
                    aria-controls={`wd-rc-${c.id}`}
                    onClick={() => onToggle?.(c.id)}
                  >
                    <Icon name="chevronDown" className="wd-group-chevron" />
                    <span>
                      <strong>{c.asset}</strong>
                      <small>
                        {c.time} · {c.headline}
                      </small>
                    </span>
                    <Reaction id={c.classification} />
                  </button>
                )}
                {expanded && (
                  <div className="wd-report-case-body" id={`wd-rc-${c.id}`}>
                    <p>
                      <b>Acontecimento.</b> {c.event}
                    </p>
                    <p>
                      <b>Fundamentação.</b> {c.hypothesis} Reação observada: {c.changeLabel ?? signedPercent(c.change)}; faixa
                      estimada: {signedPercent(c.expected[0])} a {signedPercent(c.expected[1])}. Evidência{' '}
                      {EVIDENCE_LABEL[c.evidence].toLowerCase()}.
                    </p>
                    <p>
                      <b>Conclusão.</b> {c.conclusion}
                    </p>
                    {onInvestigate && (
                      <button type="button" className="wd-link wd-link-arrow" onClick={() => onInvestigate(c.id)}>
                        Abrir investigação completa
                        <Icon name="arrowRight" />
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <section className="wd-report-block">
        <h4>Riscos e limitações</h4>
        <ul className="wd-attention">
          {LIMITATIONS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <section className="wd-report-block">
        <h4>Hipóteses descartadas</h4>
        <table className="wd-discarded">
          <thead>
            <tr>
              <th scope="col">Motivo</th>
              <th scope="col" className="wd-num">
                Qtde.
              </th>
              <th scope="col">Exemplo</th>
            </tr>
          </thead>
          <tbody>
            {day.discarded.map((d) => (
              <tr key={d.reason}>
                <th scope="row">{d.reason}</th>
                <td className="wd-num">{d.count}</td>
                <td>{d.example}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

function DailyReport() {
  const { state, dispatch } = useDemo();
  const m = state.monitor;
  const date = m.reportDate || REPORT_DAYS[REPORT_DAYS.length - 1].date;
  const cases = CASES.filter((c) => c.date === date);
  const allOpen = cases.every((c) => m.open.includes(c.id));
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    const frame = requestAnimationFrame(() => window.print());
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', done);
    };
  }, [printing]);

  return (
    <section className="wd-card wd-panel-card wd-report">
      <div className="wd-card-head wd-card-head-wrap">
        <h3>
          Relatório de {readableDate(date)}
          <span>Gerado às 19:00</span>
        </h3>
        <div className="wd-report-actions">
          <Choice
            label="Data do relatório"
            options={REPORT_DAYS.map((d) => ({ id: d.date, label: shortDate(d.date), title: readableDate(d.date) }))}
            value={date}
            onChange={(reportDate) => dispatch({ type: 'monitor', patch: { reportDate } })}
          />
          <button type="button" className="wd-button" onClick={() => setPrinting(true)}>
            <Icon name="print" />
            Imprimir ou salvar em PDF
          </button>
        </div>
      </div>
      <div className="wd-report-toolbar">
        <button
          type="button"
          className="wd-link"
          onClick={() =>
            dispatch({
              type: 'monitor',
              patch: {
                open: allOpen
                  ? m.open.filter((id) => !cases.some((c) => c.id === id))
                  : [...new Set([...m.open, ...cases.map((c) => c.id)])],
              },
            })
          }
        >
          {allOpen ? 'Recolher todos os casos' : 'Expandir todos os casos'}
        </button>
      </div>
      <ReportBody
        date={date}
        open={m.open}
        onToggle={(id) => dispatch({ type: 'toggleCase', id })}
        onInvestigate={(caseId) => dispatch({ type: 'investigate', caseId })}
      />
      {printing &&
        createPortal(
          <div className="wd-print-root">
            <header>
              <strong>Django Wealth · Monitor IA</strong>
              <h1>Relatório diário de {readableDate(date)}</h1>
              <p>Dados ilustrativos. Empresas, fundos e notícias fictícios. Documento sem recomendação de investimento.</p>
            </header>
            <ReportBody date={date} open={[]} print />
          </div>,
          document.body,
        )}
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------
   Metodologia
   ---------------------------------------------------------------------------------------------- */

const STEPS = [
  {
    title: 'Coleta',
    text: 'Notícias e comunicados são coletados continuamente e classificados por relevância econômica, ativo afetado e horário de divulgação.',
    example: 'Às 09:10, o anúncio de corte de produção de petróleo é classificado como relevante para produtoras listadas na B3 e nos EUA.',
  },
  {
    title: 'Formulação de hipóteses',
    text: 'Para cada notícia relevante, a IA formula uma hipótese econômica com a reação esperada, usando sensibilidades históricas e o contexto dos últimos 14 dias (memória de curto prazo).',
    example:
      'Com sensibilidade de 0,55 a 0,75 ao petróleo, uma alta de 6,8% no Brent sugere alta de 3,7% a 5,1% para a produtora. A memória de 14 dias registra que a ação já havia ficado para trás em outro movimento recente.',
  },
  {
    title: 'Avaliação da reação',
    text: 'A reação observada é comparada à faixa estimada, a um grupo de controle e a concorrentes, descontando fatores de mercado como juros, câmbio e índices.',
    example: 'A produtora subiu 1,9%, contra 4,6% das concorrentes e 0,0% do índice local: a hipótese de reação insuficiente se mantém.',
  },
  {
    title: 'Relatório',
    text: 'Casos que resistem à avaliação vão para o relatório diário, com fatos, hipóteses e interpretações separados. Hipóteses descartadas ficam registradas com o motivo.',
    example: 'O caso entra no relatório de 17 dez com evidência moderada; um rumor sem confirmação do mesmo dia é descartado.',
  },
];

function Methodology() {
  const { state, dispatch } = useDemo();
  const step = state.monitor.step;
  const s = STEPS[step];
  return (
    <section className="wd-card wd-panel-card wd-method">
      <ol className="wd-method-steps">
        {STEPS.map((x, i) => (
          <li key={x.title}>
            <button
              type="button"
              aria-current={i === step ? 'step' : undefined}
              data-done={i < step || undefined}
              onClick={() => dispatch({ type: 'monitor', patch: { step: i } })}
            >
              <span>{String(i + 1).padStart(2, '0')}</span>
              {x.title}
            </button>
          </li>
        ))}
      </ol>
      <div className="wd-method-body" key={step}>
        <div>
          <h3>
            {String(step + 1).padStart(2, '0')} · {s.title}
          </h3>
          <p>{s.text}</p>
        </div>
        <figure className="wd-method-example">
          <figcaption>Exemplo</figcaption>
          <p>{s.example}</p>
        </figure>
      </div>
      <div className="wd-method-nav">
        <button
          type="button"
          className="wd-button wd-button-quiet"
          disabled={step === 0}
          onClick={() => dispatch({ type: 'monitor', patch: { step: step - 1 } })}
        >
          <Icon name="chevronLeft" />
          Etapa anterior
        </button>
        <button
          type="button"
          className="wd-button wd-button-quiet"
          disabled={step === STEPS.length - 1}
          onClick={() => dispatch({ type: 'monitor', patch: { step: step + 1 } })}
        >
          Próxima etapa
          <Icon name="chevronRight" />
        </button>
      </div>
      <ul className="wd-method-limits">
        <li>Não executa operações nem envia ordens.</li>
        <li>Não acompanha carteiras de longo prazo como um robô de investimentos.</li>
        <li>Não mantém um arquivo permanente de notícias e preços: a memória é de 14 dias.</li>
        <li>Apoia a decisão do profissional, que permanece responsável pela recomendação.</li>
      </ul>
    </section>
  );
}
