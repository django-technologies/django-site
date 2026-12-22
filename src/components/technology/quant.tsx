import { useState, type CSSProperties } from 'react';
import { classes, decimal, deepestDrawdown, percent, research as r } from './research';
import { delay, type VisualMeta } from './signals';

export const meta: VisualMeta = {
  name: 'Laboratório quantitativo',
  duration: 9,
  steps: [
    ['Séries', 0],
    ['Bandas', 1.7],
    ['Histograma', 3.2],
    ['Correlação', 5.2],
    ['Indicadores', 6.7],
  ],
};

const DAYS = r.returns.length;
/** Janela da média móvel: a primeira banda corresponde ao pregão WINDOW − 1. */
const WINDOW = r.price.length - r.bands.length + 1;
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// Escala do gráfico principal: limites arredondados que contêm séries e bandas.
const high = Math.ceil(Math.max(...r.bands.map((v) => v.upper), ...r.price, ...r.reference) / 5) * 5;
const low = Math.floor(Math.min(...r.bands.map((v) => v.lower), ...r.price, ...r.reference) / 5) * 5;
const W = 600,
  H = 200;
const x = (i: number) => (i / DAYS) * W;
const y = (v: number) => ((high - v) / (high - low)) * H;
const polyline = (s: readonly number[], offset = 0) =>
  s.map((v, i) => x(i + offset).toFixed(1) + ',' + y(v).toFixed(1)).join(' ');
const average = r.bands.map((b) => b.center);
const envelope = [
  polyline(r.bands.map((b) => b.upper), WINDOW - 1),
  polyline(r.bands.map((b) => b.lower), WINDOW - 1)
    .split(' ')
    .reverse()
    .join(' '),
].join(' ');
const ticks = Array.from({ length: (high - low) / 5 + 1 }, (_, k) => high - k * 5);

// Pico e vale do drawdown máximo, calculados sobre a mesma série.
const drawdownSpan = deepestDrawdown(r.price);
const totalReturn = r.price[DAYS] / r.price[0] - 1;

const SERIES = [
  { label: 'Série analisada', values: r.price, offset: 0, className: 'analyzed', start: 0.35, length: 1.8 },
  { label: 'Referência', values: r.reference, offset: 0, className: 'reference', start: 0.2, length: 1.6 },
  { label: 'Média móvel 20', values: average, offset: WINDOW - 1, className: 'average', start: 1.0, length: 1.4 },
] as const;

function Prices() {
  const [day, set] = useState(DAYS);
  const value = (s: (typeof SERIES)[number]) => s.values[day - s.offset];
  const band = r.bands[day - (WINDOW - 1)];
  return (
    <div className="pricePanel">
      <div className="legend">
        {SERIES.map((s) => (
          <span key={s.label} className={s.className}>
            <i />
            {s.label} <b>{value(s) === undefined ? '—' : decimal(value(s)!, 1)}</b>
          </span>
        ))}
        <span className="bandKey">
          <i />
          Faixa ±2σ (20 pregões)
        </span>
      </div>
      <div className="prices">
        <div className="axis">
          {ticks.map((t) => (
            <span key={t} style={{ top: (y(t) / H) * 100 + '%' }}>
              {t}
            </span>
          ))}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          {ticks.map((t) => (
            <path key={t} d={`M0 ${y(t)}H${W}`} className="gridline" />
          ))}
          {MONTHS.map((_, k) => (
            <path key={k} d={`M${x(k * 21)} 0V${H}`} className="gridline faint" />
          ))}
          <rect
            x={x(drawdownSpan.peak)}
            width={x(drawdownSpan.trough) - x(drawdownSpan.peak)}
            y="0"
            height={H}
            className="drawdownZone on"
            style={delay(2.9)}
          />
          <polygon points={envelope} className="band reveal" style={delay(1.7)} />
          {SERIES.map((s) => (
            <polyline
              key={s.label}
              points={polyline(s.values, s.offset)}
              className={'series reveal ' + s.className}
              style={{ ...delay(s.start), animationDuration: s.length + 's' }}
            />
          ))}
        </svg>
        <span
          className="drawdownLabel on"
          style={{ left: (x(drawdownSpan.peak) / W) * 100 + '%', ...delay(3.0) } as CSSProperties}
        >
          DD máx. {percent(drawdownSpan.depth).replace('-', '−')}
        </span>
        <div className="cursor on" style={{ left: (day / DAYS) * 100 + '%', ...delay(2.6) } as CSSProperties}>
          <i style={{ top: (y(r.price[day]) / H) * 100 + '%' }} />
        </div>
        <input
          type="range"
          min={0}
          max={DAYS}
          value={day}
          onChange={(e) => set(+e.target.value)}
          aria-label="Pregão analisado"
          aria-valuetext={`Pregão ${day}: série ${decimal(r.price[day])}, referência ${decimal(r.reference[day])}`}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') return;
            const box = e.currentTarget.getBoundingClientRect();
            set(Math.min(DAYS, Math.max(0, Math.round((DAYS * (e.clientX - box.left)) / box.width))));
          }}
        />
      </div>
      <div className="months">
        {MONTHS.map((m, k) =>
          k % 2 ? null : (
            <span key={m} style={{ left: (x(k * 21) / W) * 100 + '%' }}>
              {m}
            </span>
          ),
        )}
      </div>
      <div className="reading">
        <span>Pregão {day}</span>
        <span>
          {band ? `Faixa ${decimal(band.lower, 1)} – ${decimal(band.upper, 1)}` : 'Janela de 20 pregões em formação'}
        </span>
      </div>
    </div>
  );
}

const limit = Math.max(...r.bins.map((b) => b.count), ...r.normal) * 1.08;
const radius = -r.bins[0].start;
const mu = r.returns.reduce((a, b) => a + b, 0) / DAYS;
const sigma = r.volatility / Math.sqrt(252);
/** Posição (%) de um retorno no eixo horizontal do histograma. */
const along = (v: number) => ((v + radius) / (2 * radius)) * 100;
const curve = r.normal.map((v, i) => i + ',' + (100 - (100 * v) / limit).toFixed(2)).join(' ');
const HIST = 3.2;

function Histogram() {
  const [bin, set] = useState(r.bins.findIndex((b) => b.start <= mu && b.end > mu));
  const b = r.bins[bin];
  return (
    <div className="study">
      <h5>Distribuição dos retornos diários</h5>
      <div className="histogram">
        {[-2, 0, 2].map((k) => (
          <i
            key={k}
            className={'marker on' + (k ? '' : ' mean')}
            style={{ left: along(mu + k * sigma) + '%', ...delay(HIST + 1.4) } as CSSProperties}
          >
            <span>{k ? (k > 0 ? '+2σ' : '−2σ') : 'μ'}</span>
          </i>
        ))}
        {r.bins.map((v, i) => (
          <button
            type="button"
            key={i}
            aria-label={`${percent(v.start)} a ${percent(v.end)}: ${v.count} pregões${v.tail ? ', extremo' : ''}`}
            aria-pressed={i === bin}
            onClick={() => set(i)}
            onFocus={() => set(i)}
            onPointerEnter={() => set(i)}
          >
            <span
              className={'barGrow' + (v.tail ? ' tail' : '')}
              style={{ height: (v.count / limit) * 100 + '%', ...delay(HIST + i * 0.055) }}
            />
          </button>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={curve} className="normal reveal" style={delay(HIST + 0.95)} />
        </svg>
      </div>
      <div className="scale">
        <span>{percent(r.bins[0].start)}</span>
        <span>0%</span>
        <span>{percent(r.bins[r.bins.length - 1].end)}</span>
      </div>
      <div className="reading">
        <span>
          {percent(b.start)} a {percent(b.end)}
        </span>
        <span>
          {b.count} pregões{b.tail ? ' · extremo' : ''}
        </span>
      </div>
    </div>
  );
}

const MATRIX = 5.2;
const shade = (v: number) =>
  `color-mix(in srgb, ${v < 0 ? '#c49a5a' : '#3fae3a'} ${Math.round(8 + Math.abs(v) * 82)}%, #121815)`;

function Matrix() {
  const [cell, set] = useState(1);
  const a = Math.floor(cell / 5),
    b = cell % 5;
  return (
    <div className="study">
      <h5>Correlação entre classes</h5>
      <div className="matrix" role="group" aria-label="Matriz de correlação dos retornos">
        <span />
        {classes.map((c) => (
          <span key={c} className="head">
            <abbr title={c}>{c.slice(0, 3)}</abbr>
          </span>
        ))}
        {r.matrix.map((row, i) => (
          <div key={i}>
            <span className="rowHead">{classes[i]}</span>
            {row.map((value, j) => {
              const k = i * 5 + j;
              return (
                <button
                  type="button"
                  key={j}
                  aria-pressed={cell === k}
                  aria-label={`${classes[i]} e ${classes[j]}: ${decimal(value)}`}
                  className={'on' + (Math.abs(value) > 0.55 ? ' strong' : '')}
                  style={{ ...delay(MATRIX + (i + j) * 0.09), background: shade(value) }}
                  onFocus={() => set(k)}
                  onPointerEnter={() => set(k)}
                  onClick={() => set(k)}
                >
                  {i === j ? '1' : decimal(value, 2).replace('-', '−')}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="diverging on" style={delay(MATRIX + 0.9)}>
        <span>−1</span>
        <i />
        <span>0</span>
        <i />
        <span>+1</span>
      </div>
      <div className="reading">
        <span>
          {classes[a]} × {classes[b]}
        </span>
        <span>{decimal(r.matrix[a][b])}</span>
      </div>
    </div>
  );
}

export default function QuantResearchVisual() {
  const stats = [
    ['Volatilidade anual', percent(r.volatility), 'Desvio-padrão × √252'],
    ['Correlação', decimal(r.correlation), 'Série × referência'],
    ['Drawdown máximo', percent(r.drawdown), 'Pico ao vale'],
    ['Retorno no período', (totalReturn > 0 ? '+' : '') + percent(totalReturn), '252 pregões'],
  ];
  return (
    <div className="research">
      <div className="terminalHead">
        <span>Série analisada × referência</span>
        <span>252 pregões · diário · base 100</span>
      </div>
      <Prices />
      <div className="studies">
        <Histogram />
        <Matrix />
      </div>
      <dl className="statistics">
        {stats.map(([term, value, note], i) => (
          <div key={term} className="rise" style={delay(6.7 + i * 0.15)}>
            <dt>{term}</dt>
            <dd>{value.replace('-', '−')}</dd>
            <small>{note}</small>
          </div>
        ))}
      </dl>
      <p className="footnote">Séries sintéticas determinísticas · dados ilustrativos</p>
    </div>
  );
}
