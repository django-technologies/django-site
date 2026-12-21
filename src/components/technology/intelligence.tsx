import type { CSSProperties } from 'react';
import { Pulse, delay, type VisualMeta } from './signals';

export const meta: VisualMeta = {
  name: 'Inteligência de mercado',
  duration: 9.5,
  steps: [
    ['Recebimento', 0],
    ['Leitura', 0.9],
    ['Extração', 2.3],
    ['Contexto', 3.9],
    ['Síntese', 5.6],
  ],
};

/** Trechos dos documentos; o número indica o fator financeiro extraído. */
type Span = readonly [text: string, factor?: number];
const DOCS: readonly { time: string; desk: string; title: string; body: readonly Span[] }[] = [
  {
    time: '09:10',
    desk: 'Economia',
    title: 'Banco central eleva a taxa de juros.',
    body: [['Comitê decide elevar a '], ['taxa de juros', 0], [' básica e reforça a atenção à inflação.']],
  },
  {
    time: '09:32',
    desk: 'Empresas',
    title: 'Companhia divulga resultado trimestral.',
    body: [
      ['Receita', 1],
      [' cresce no trimestre; a '],
      ['margem operacional', 2],
      [' recua e o '],
      ['endividamento', 3],
      [' fica estável.'],
    ],
  },
  {
    time: '10:05',
    desk: 'Indústria',
    title: 'Setor industrial registra desaceleração.',
    body: [['Indicadores apontam menor '], ['demanda', 4], [' por bens de capital no trimestre.']],
  },
];
const FACTORS = ['Taxa de juros', 'Receita', 'Margem operacional', 'Endividamento', 'Demanda'];
/** Instante em que cada termo é destacado no texto. */
const MARK = [2.3, 2.5, 2.65, 2.8, 3.0];
/** Documento de origem e centro horizontal (%) de cada fator. */
const SOURCE = [0, 1, 1, 1, 2];

const NODES = [
  { id: 'event', x: 13, y: 30, name: 'Evento econômico', note: 'Elevação de juros', at: 3.95 },
  { id: 'macro', x: 50, y: 30, name: 'Variáveis macro', note: 'Juros · inflação · atividade', at: 4.25 },
  { id: 'prices', x: 87, y: 30, name: 'Preços', note: 'Reação e volatilidade', at: 5.05 },
  { id: 'sector', x: 31, y: 74, name: 'Setor', note: 'Indústria · demanda', at: 4.4 },
  { id: 'company', x: 69, y: 74, name: 'Empresa', note: 'Receita · margem · dívida', at: 4.7 },
] as const;
const EDGES = [
  ['event', 'macro'],
  ['event', 'sector'],
  ['macro', 'company'],
  ['sector', 'company'],
  ['macro', 'prices'],
  ['company', 'prices'],
] as const;
const node = (id: string) => NODES.find((n) => n.id === id)!;

/** Curva de juros fictícia (% a.a.) antes e depois do evento. */
const TENORS = ['1A', '2A', '3A', '5A', '10A'];
const BEFORE = [10.4, 10.85, 11.15, 11.5, 11.8];
const AFTER = [10.95, 11.3, 11.5, 11.7, 11.9];

const BRIEF = 5.6;

function Documents() {
  return (
    <div className="dispatches" aria-hidden="true">
      {DOCS.map((doc, i) => (
        <article key={doc.time} className="dispatch rise" style={delay(0.1 + i * 0.25)}>
          <header>
            <span>{doc.desk}</span>
            <time>{doc.time}</time>
          </header>
          <h5>{doc.title}</h5>
          <p>
            {doc.body.map(([text, factor], k) =>
              factor === undefined ? (
                <span key={k}>{text}</span>
              ) : (
                <mark key={k} style={delay(MARK[factor])}>
                  {text}
                </mark>
              ),
            )}
          </p>
          <i className="scan" style={delay(0.9 + i * 0.3)} />
        </article>
      ))}
    </div>
  );
}

function Links() {
  const docX = [100 / 6, 50, 500 / 6];
  return (
    <svg className="links" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      {FACTORS.map((_, k) => {
        const a = docX[SOURCE[k]],
          b = 10 + k * 20;
        return <Pulse key={k} d={`M${a} 0C${a} 22 ${b} 18 ${b} 40`} start={MARK[k] + 0.2} duration={0.6} />;
      })}
    </svg>
  );
}

function Graph() {
  return (
    <div className="graph" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {EDGES.map(([from, to]) => {
          const a = node(from),
            b = node(to);
          const start = Math.max(a.at, b.at) - 0.05;
          return (
            <g key={from + to} className="on" style={delay(start - 0.15)}>
              <Pulse d={`M${a.x} ${a.y}L${b.x} ${b.y}`} start={start} duration={0.55} />
            </g>
          );
        })}
      </svg>
      {NODES.map((n) => (
        <div
          key={n.id}
          className={'node ' + (n.y > 50 ? 'below' : 'above') + (n.x < 20 ? ' start' : n.x > 80 ? ' end' : '')}
          style={{ left: n.x + '%', top: n.y + '%', ...delay(n.at) } as CSSProperties}
        >
          <i style={delay(n.at)} />
          <span>
            <strong>{n.name}</strong>
            <small>{n.note}</small>
          </span>
        </div>
      ))}
    </div>
  );
}

function YieldCurve() {
  const x = (i: number) => 26 + i * 41,
    y = (v: number) => 92 - ((v - 10.2) / 1.9) * 76;
  const line = (s: number[]) => s.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v).toFixed(1)}`).join('');
  return (
    <figure className="curve">
      <svg viewBox="0 0 200 112" role="img" aria-label="Curva de juros fictícia: antes e depois do evento, com alta mais intensa nos vencimentos curtos.">
        {[10.5, 11, 11.5, 12].map((v) => (
          <g key={v}>
            <path d={`M22 ${y(v).toFixed(1)}H196`} className="gridline" />
            <text x="18" y={y(v) + 3} textAnchor="end">
              {v.toFixed(1).replace('.', ',')}
            </text>
          </g>
        ))}
        {TENORS.map((t, i) => (
          <text key={t} x={x(i)} y="108" textAnchor="middle">
            {t}
          </text>
        ))}
        <path d={line(BEFORE)} className="before" />
        <path d={line(AFTER)} className="after trace" pathLength={1} style={delay(BRIEF + 0.55)} />
        <path
          d={`${line(AFTER)}L${x(4)} ${y(BEFORE[4]).toFixed(1)}${[3, 2, 1, 0].map((i) => `L${x(i)} ${y(BEFORE[i]).toFixed(1)}`).join('')}Z`}
          className="spread on"
          style={delay(BRIEF + 1.3)}
        />
        {AFTER.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r="2.2" className="on" style={delay(BRIEF + 0.65 + i * 0.12)} />
        ))}
      </svg>
      <figcaption>
        <span className="legendBefore">Antes</span>
        <span className="legendAfter">Depois</span>
        Curva de juros · % a.a.
      </figcaption>
    </figure>
  );
}

function Brief() {
  return (
    <section className="brief rise" style={delay(BRIEF)}>
      <header>
        <div>
          <small>Síntese · 10:06</small>
          <h5>Análise de mercado</h5>
        </div>
        <span className="badge">Simulação ilustrativa</span>
      </header>
      <div className="briefBody">
        <dl>
          {[
            ['Evento identificado', 'Elevação da taxa de juros'],
            ['Possíveis impactos', 'Custo de capital e demanda por crédito'],
            ['Variáveis a acompanhar', 'Curva de juros, inflação e atividade econômica'],
          ].map(([term, value], i) => (
            <div key={term} className="rise" style={delay(BRIEF + 0.35 + i * 0.35)}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <YieldCurve />
      </div>
      <p className="disclaimer on" style={delay(BRIEF + 1.6)}>
        Conteúdo fictício para demonstração. Não constitui recomendação de compra ou venda.
      </p>
    </section>
  );
}

export default function ArtificialIntelligenceVisual() {
  return (
    <div className="intelligence">
      <div className="aiFlow">
        <Documents />
        <Links />
        <ol className="factors" aria-hidden="true">
          {FACTORS.map((factor, k) => (
            <li key={factor} style={delay(MARK[k] + 0.7)}>
              {factor}
            </li>
          ))}
        </ol>
        <Graph />
      </div>
      <p className="srOnly">
        Três notícias fictícias são lidas; taxa de juros, receita, margem operacional, endividamento e demanda são
        extraídos e relacionados a evento econômico, variáveis macroeconômicas, setor, empresa e preços.
      </p>
      <Brief />
    </div>
  );
}
