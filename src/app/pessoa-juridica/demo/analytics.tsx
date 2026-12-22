'use client';

import { useMemo, useState } from 'react';
import {
  BENCHMARKS,
  OFFICE,
  correlation,
  monthlyTable,
  performance,
  risk,
  subjectTotal,
  type BenchmarkId,
  type SubjectId,
} from './analytics-data';
import { AllocationTab, AttributionTab } from './analytics-portfolio';
import { ClientPicker } from './client-picker';
import { Choice, PageControls, PageHead, Tabs, periodPhrase } from './controls';
import { CLIENT_COUNT, PERIODS, clientById, type PeriodId } from './data';
import {
  HIDDEN,
  axisPercent,
  decimal2,
  money,
  percent1,
  percent2,
  plural,
  readableDate,
  signedCompact,
  signedMoney,
  signedPercent,
  signedPp,
} from './format';
import { LineChart, type ChartSeries } from './line-chart';
import { MetricCard } from './metric-card';
import { DEFAULT_CLIENT_ID, useDemo, type AnalyticsTab, type RiskView } from './state';

const TABS: readonly { id: AnalyticsTab; label: string }[] = [
  { id: 'returns', label: 'Rentabilidade' },
  { id: 'risk', label: 'Risco' },
  { id: 'allocation', label: 'Alocação' },
  { id: 'attribution', label: 'Atribuição' },
];
const PORTFOLIO_COLOR = '#2f9e44';
const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

/** Funcionalidade Análises: desempenho, risco, alocação e atribuição da carteira escolhida. */
export function AnalyticsView({ flow }: { flow: boolean }) {
  const { state, dispatch } = useDemo();
  const a = state.analytics;
  const clientId = state.wealth.clientId ?? DEFAULT_CLIENT_ID;
  const subject: SubjectId = a.scope === 'office' ? OFFICE : clientId;
  const { period, hidden } = state;

  return (
    <div className="wd-page wd-analytics">
      <PageHead title="Análises" description="Entenda o desempenho, os riscos e os fatores que influenciam cada carteira.">
        <PageControls />
      </PageHead>

      <div className="wd-subject">
        <Choice
          label="Carteira analisada"
          options={[
            { id: 'client', label: 'Cliente' },
            { id: 'office', label: 'Escritório' },
          ]}
          value={a.scope}
          onChange={(scope) => dispatch({ type: 'analytics', patch: { scope, focus: null } })}
        />
        {a.scope === 'client' ? (
          <ClientPicker
            clientId={clientId}
            hidden={hidden}
            onSelect={(id) => dispatch({ type: 'selectClient', clientId: id })}
          />
        ) : (
          <div className="wd-office-card">
            <span className="wd-avatar-lg wd-office-mark" aria-hidden="true">
              DT
            </span>
            <span>
              <strong>Carteira consolidada do escritório</strong>
              <small>
                {CLIENT_COUNT} clientes · {hidden ? 'R$ ' + HIDDEN : money(subjectTotal(OFFICE))}
              </small>
            </span>
          </div>
        )}
        <Tabs
          tabs={TABS}
          value={a.tab}
          onChange={(tab) => dispatch({ type: 'analytics', patch: { tab } })}
          label="Análises"
          idPrefix="wd-analytics"
        />
      </div>

      <div
        className="wd-tab-panel"
        role="tabpanel"
        id="wd-analytics-panel"
        aria-labelledby={`wd-analytics-tab-${a.tab}`}
        key={a.tab}
      >
        {a.tab === 'returns' && <ReturnsTab subject={subject} period={period} hidden={hidden} />}
        {a.tab === 'risk' && <RiskTab subject={subject} period={period} />}
        {a.tab === 'allocation' && <AllocationTab subject={subject} hidden={hidden} flow={flow} />}
        {a.tab === 'attribution' && <AttributionTab subject={subject} period={period} hidden={hidden} flow={flow} />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------------
   Rentabilidade
   ---------------------------------------------------------------------------------------------- */

function ReturnsTab({ subject, period, hidden }: { subject: SubjectId; period: PeriodId; hidden: boolean }) {
  const { state, dispatch } = useDemo();
  const hiddenSeries = state.analytics.hiddenSeries;
  const perf = performance(subject, period);
  const series = useMemo<ChartSeries[]>(() => {
    const p = performance(subject, period);
    return [
      { id: 'portfolio', name: 'Carteira', color: PORTFOLIO_COLOR, values: p.portfolio, emphasis: true },
      ...BENCHMARKS.filter((b) => !hiddenSeries.includes(b.id)).map((b) => ({
        id: b.id,
        name: b.name,
        color: b.color,
        values: p.benchmarks[b.id],
      })),
    ];
  }, [subject, period, hiddenSeries]);
  const name = subject === OFFICE ? 'do escritório' : 'de ' + clientById(subject).name;

  return (
    <>
      <div className="wd-metrics wd-metrics-4">
        <MetricCard
          label={'Rentabilidade ' + period}
          icon="trend"
          tone={perf.total < 0 ? 'down' : 'up'}
          value={signedPercent(perf.total)}
          detail={periodPhrase(period)}
          hint="Rentabilidade acumulada ponderada no tempo: desconsidera o efeito de aportes e resgates."
        />
        <MetricCard
          label="CDI no período"
          icon="analytics"
          value={signedPercent(perf.cdi)}
          detail={`${percent1(perf.total / perf.cdi)} do CDI`}
          hint="Variação acumulada do CDI ilustrativo no mesmo período."
        />
        <MetricCard
          label="Excesso sobre o CDI"
          icon="spark"
          tone={perf.excess < 0 ? 'down' : 'up'}
          value={signedPp(perf.excess)}
          detail="Diferença em pontos percentuais"
          hint="Rentabilidade da carteira menos a do CDI, em pontos percentuais (p.p.)."
        />
        <MetricCard
          label="Resultado financeiro"
          icon="wallet"
          tone={perf.result < 0 ? 'down' : 'up'}
          value={hidden ? 'R$ ' + HIDDEN : signedMoney(perf.result)}
          compact={hidden ? undefined : signedCompact(perf.result)}
          detail="Ganho de mercado, sem movimentações"
          hint="Resultado dos investimentos no período, excluindo aportes e resgates."
        />
      </div>

      <section className="wd-card wd-panel-card">
        <div className="wd-card-head">
          <h3>Rentabilidade acumulada</h3>
          <span>{periodPhrase(period)}</span>
        </div>
        <div className="wd-series-legend" role="group" aria-label="Séries do gráfico">
          <button type="button" aria-pressed="true" aria-disabled="true" title="A carteira permanece sempre visível">
            <i style={{ background: PORTFOLIO_COLOR }} />
            Carteira <b>{signedPercent(perf.total)}</b>
          </button>
          {BENCHMARKS.map((b) => {
            const on = !hiddenSeries.includes(b.id);
            const values = perf.benchmarks[b.id];
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={on}
                title={on ? `Ocultar ${b.name}` : `Mostrar ${b.name}`}
                onClick={() => dispatch({ type: 'toggleSeries', id: b.id as BenchmarkId })}
              >
                <i style={{ background: on ? b.color : 'transparent', borderColor: b.color }} />
                {b.name} <b>{signedPercent(values[values.length - 1])}</b>
              </button>
            );
          })}
        </div>
        <LineChart
          className="wd-chart-lg"
          dates={perf.dates}
          series={series}
          format={signedPercent}
          axis={axisPercent}
          zero
          revealKey={subject + period}
          label={`Rentabilidade acumulada da carteira ${name} em ${PERIODS.find((p) => p.id === period)!.label}: ${signedPercent(perf.total)}, contra ${signedPercent(perf.cdi)} do CDI.`}
        />
        <p className="wd-footnote">
          Referências de mercado ilustrativas, para comparação. S&amp;P 500 convertido para reais.
        </p>
      </section>

      <MonthlyReturns subject={subject} />
    </>
  );
}

function MonthlyReturns({ subject }: { subject: SubjectId }) {
  const rows = monthlyTable(subject);
  const max = Math.max(...rows.flatMap((r) => r.months.filter((v): v is number => v !== null).map(Math.abs)));
  const tone = (v: number) => {
    const alpha = Math.min(1, Math.abs(v) / max) * 0.32 + 0.04;
    return v >= 0 ? `rgb(47 158 68 / ${alpha})` : `rgb(196 65 58 / ${alpha})`;
  };
  return (
    <section className="wd-card wd-panel-card">
      <div className="wd-card-head">
        <h3>Rentabilidade mensal</h3>
        <span>Composição geométrica dos retornos diários</span>
      </div>
      <div className="wd-heat-scroll">
        <table className="wd-heat">
          <thead>
            <tr>
              <th scope="col">Ano</th>
              {MONTHS.map((m) => (
                <th key={m} scope="col">
                  {m}
                </th>
              ))}
              <th scope="col">No ano</th>
              <th scope="col">Desde o início</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.year}>
                <th scope="row">{r.year}</th>
                {r.months.map((v, m) => (
                  <td
                    key={m}
                    style={v === null ? undefined : { background: tone(v) }}
                    title={
                      v === null
                        ? undefined
                        : `${MONTHS[m]}/${r.year}: ${signedPercent(v)}${r.partial.includes(m) ? ' (mês parcial)' : ''}`
                    }
                  >
                    {v === null ? '' : signedPercent(v).replace('%', '')}
                    {v !== null && r.partial.includes(m) && <sup>*</sup>}
                  </td>
                ))}
                <td className="wd-heat-total" data-tone={r.ytd < 0 ? 'down' : 'up'}>
                  {signedPercent(r.ytd)}
                </td>
                <td className="wd-heat-total">{signedPercent(r.cumulative)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="wd-footnote">
        <span className="wd-swipe-hint">Deslize a tabela para ver todos os meses. </span>
        Valores em %. * Mês parcial: a série começa em {readableDate('2024-12-18')} e vai até a data-base.
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------------------------------------
   Risco
   ---------------------------------------------------------------------------------------------- */

const RISK_VIEWS: readonly { id: RiskView; label: string }[] = [
  { id: 'drawdown', label: 'Drawdown' },
  { id: 'volatility', label: 'Volatilidade' },
  { id: 'correlation', label: 'Correlação' },
];

function RiskTab({ subject, period }: { subject: SubjectId; period: PeriodId }) {
  const { state, dispatch } = useDemo();
  const a = state.analytics;
  const r = risk(subject, period);
  const perf = performance(subject, period);
  const ibovVol = useMemo(() => {
    const v = risk(subject, period).benchmarkVol.ibov;
    return v.reduce((s, x) => s + x, 0) / v.length;
  }, [subject, period]);

  return (
    <>
      <div className="wd-metrics wd-metrics-4">
        <MetricCard
          label="Volatilidade anualizada"
          icon="analytics"
          value={percent2(r.volatility)}
          detail={`Ibovespa ~${percent1(ibovVol)} no período`}
          hint="Desvio-padrão dos retornos diários multiplicado por √252. Mede a intensidade das oscilações."
        />
        <MetricCard
          label="Índice de Sharpe"
          icon="spark"
          tone={r.sharpe < 0 ? 'down' : 'up'}
          value={decimal2(r.sharpe)}
          detail="Retorno acima do CDI por unidade de risco"
          hint="(Retorno anualizado − CDI anualizado) ÷ volatilidade anualizada. Negativo quando a carteira rende menos que o CDI."
        />
        <MetricCard
          label="Drawdown máximo"
          icon="trend"
          tone="down"
          value={percent2(r.maxDrawdown)}
          detail={r.recovery === null ? 'Ainda não recuperado' : `Recuperado em ${readableDate(perf.dates[r.recovery])}`}
          hint="Maior queda acumulada entre um pico e o vale seguinte dentro do período."
        />
        <MetricCard
          label="Beta vs Ibovespa"
          icon="layers"
          value={decimal2(r.beta)}
          detail="Sensibilidade ao mercado de ações"
          hint="Covariância dos retornos diários com o Ibovespa dividida pela variância do índice. 1,00 acompanha o índice."
        />
      </div>

      <section className="wd-card wd-panel-card">
        <div className="wd-card-head wd-card-head-wrap">
          <Choice
            label="Indicador de risco"
            options={RISK_VIEWS}
            value={a.riskView}
            onChange={(riskView) => dispatch({ type: 'analytics', patch: { riskView } })}
          />
          {a.riskView === 'volatility' && (
            <Choice
              label="Comparar com"
              options={BENCHMARKS.filter((b) => b.id !== 'ipca').map((b) => ({ id: b.id, label: b.name }))}
              value={a.volBenchmark}
              onChange={(volBenchmark) => dispatch({ type: 'analytics', patch: { volBenchmark } })}
            />
          )}
          {a.riskView === 'correlation' && (
            <Choice
              label="Agrupar por"
              options={[
                { id: 'class', label: 'Classes' },
                { id: 'asset', label: 'Principais ativos' },
              ]}
              value={a.correlation}
              onChange={(correlation) => dispatch({ type: 'analytics', patch: { correlation } })}
            />
          )}
        </div>
        {a.riskView === 'drawdown' && <Drawdown subject={subject} period={period} />}
        {a.riskView === 'volatility' && <Volatility subject={subject} period={period} benchmark={a.volBenchmark} />}
        {a.riskView === 'correlation' && <Correlation subject={subject} period={period} mode={a.correlation} />}
      </section>
    </>
  );
}

function Drawdown({ subject, period }: { subject: SubjectId; period: PeriodId }) {
  const r = risk(subject, period);
  const perf = performance(subject, period);
  const series = useMemo<ChartSeries[]>(
    () => [{ id: 'dd', name: 'Drawdown', color: '#c4413a', values: risk(subject, period).drawdown, emphasis: true }],
    [subject, period],
  );
  const end = r.recovery ?? perf.dates.length - 1;
  const days = (r.recovery ?? perf.dates.length - 1) - r.trough;
  return (
    <>
      <p className="wd-chart-caption">
        Maior queda de <strong data-tone="down">{percent2(r.maxDrawdown)}</strong> entre {readableDate(perf.dates[r.peak])} e{' '}
        {readableDate(perf.dates[r.trough])}.{' '}
        {r.recovery === null
          ? `Ainda não recuperada até a data-base (${plural(days, 'pregão', 'pregões')} após o vale).`
          : `Recuperada em ${readableDate(perf.dates[r.recovery])}, ${plural(days, 'pregão', 'pregões')} após o vale.`}
      </p>
      <LineChart
        className="wd-chart-lg"
        dates={perf.dates}
        series={series}
        format={percent2}
        axis={axisPercent}
        zero
        fillToZero
        revealKey={subject + period}
        bands={r.maxDrawdown < 0 ? [{ from: r.peak, to: end, label: 'Período de queda e recuperação' }] : []}
        points={r.maxDrawdown < 0 ? [{ index: r.trough, series: 'dd', label: 'Vale' }] : []}
        label={`Drawdown da carteira: queda máxima de ${percent2(r.maxDrawdown)}.`}
      />
      <p className="wd-footnote">
        Faixa destacada: do pico anterior até a recuperação (ou até a data-base, se ainda não recuperado).
      </p>
    </>
  );
}

function Volatility({ subject, period, benchmark }: { subject: SubjectId; period: PeriodId; benchmark: BenchmarkId }) {
  const perf = performance(subject, period);
  const b = BENCHMARKS.find((x) => x.id === benchmark)!;
  const series = useMemo<ChartSeries[]>(() => {
    const r = risk(subject, period);
    return [
      { id: 'portfolio', name: 'Carteira', color: PORTFOLIO_COLOR, values: r.rollingVol, emphasis: true },
      { id: b.id, name: b.name, color: b.color, values: r.benchmarkVol[b.id] },
    ];
  }, [subject, period, b]);
  return (
    <>
      <p className="wd-chart-caption">
        Volatilidade anualizada em janelas móveis de 21 pregões. Os primeiros pontos usam pregões anteriores ao
        período, para que a janela esteja sempre completa.
      </p>
      <LineChart
        className="wd-chart-lg"
        dates={perf.dates}
        series={series}
        format={percent2}
        axis={axisPercent}
        zero
        revealKey={subject + period + benchmark}
        label={`Volatilidade móvel de 21 pregões da carteira comparada a ${b.name}.`}
      />
    </>
  );
}

function corrColor(v: number) {
  const t = Math.min(1, Math.abs(v));
  // Divergente: azul (negativa) – branco – verde (positiva).
  const [r, g, b] = v >= 0 ? [47, 158, 68] : [70, 110, 170];
  const mix = (c: number) => Math.round(255 + (c - 255) * t * 0.85);
  return `rgb(${mix(r)} ${mix(g)} ${mix(b)})`;
}
function corrWords(v: number) {
  const a = Math.abs(v);
  const strength = a >= 0.7 ? 'forte' : a >= 0.4 ? 'moderada' : a >= 0.2 ? 'fraca' : 'muito fraca';
  if (a < 0.2) return 'praticamente independentes: os movimentos de um pouco dizem sobre o outro';
  return v > 0
    ? `tendem a se mover na mesma direção (relação ${strength})`
    : `tendem a se mover em direções opostas (relação ${strength}), o que ajuda a diversificar`;
}

function Correlation({ subject, period, mode }: { subject: SubjectId; period: PeriodId; mode: 'class' | 'asset' }) {
  const { labels, matrix } = correlation(subject, period, mode);
  const [active, setActive] = useState<[number, number] | null>(null);
  const cell = active && active[0] !== active[1] ? active : null;
  if (labels.length < 2)
    return <p className="wd-empty">A carteira tem um único grupo de ativos: não há correlações a comparar.</p>;
  return (
    <div className="wd-corr-wrap">
      <div className="wd-corr" style={{ gridTemplateColumns: `minmax(7em, auto) repeat(${labels.length}, minmax(3.2em, 1fr))` }}>
        <span />
        {labels.map((l, j) => (
          <span key={l} className="wd-corr-col" title={l} data-active={cell && (cell[1] === j || cell[0] === j) ? '' : undefined}>
            {j + 1}
          </span>
        ))}
        {labels.map((row, i) => (
          <div key={row} className="wd-corr-row" role="presentation">
            <span className="wd-corr-label" data-active={cell && (cell[0] === i || cell[1] === i) ? '' : undefined}>
              <b>{i + 1}</b>
              {row}
            </span>
            {matrix[i].map((v, j) => (
              <button
                key={j}
                type="button"
                style={{ background: corrColor(v) }}
                data-strong={Math.abs(v) > 0.55 || undefined}
                data-active={active && active[0] === i && active[1] === j ? '' : undefined}
                aria-label={`${row} e ${labels[j]}: correlação ${decimal2(v)}`}
                onPointerEnter={() => setActive([i, j])}
                onFocus={() => setActive([i, j])}
                onClick={() => setActive([i, j])}
              >
                {decimal2(v)}
              </button>
            ))}
          </div>
        ))}
      </div>
      <aside className="wd-corr-note" aria-live="polite">
        <div className="wd-corr-scale" aria-hidden="true">
          <span>−1</span>
          <i />
          <span>+1</span>
        </div>
        {cell ? (
          <p>
            <strong>
              {labels[cell[0]]} × {labels[cell[1]]}: {decimal2(matrix[cell[0]][cell[1]])}
            </strong>
            Nos retornos diários de {periodPhrase(period).toLowerCase()}, esses grupos {corrWords(matrix[cell[0]][cell[1]])}.
          </p>
        ) : (
          <p>
            <strong>Como ler</strong>
            Correlação de −1 a +1 entre os retornos diários. Valores próximos de +1 indicam movimentos semelhantes;
            próximos de 0, independência; negativos, movimentos opostos. Passe o cursor ou toque em uma célula.
          </p>
        )}
      </aside>
    </div>
  );
}

