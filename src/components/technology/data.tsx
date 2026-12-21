import type { CSSProperties } from 'react';
import { currency, gross, positions, records, running, total } from './positions';
import { Swap, delay, type VisualMeta } from './signals';

export const meta: VisualMeta = {
  name: 'Pipeline de dados financeiros',
  duration: 9.5,
  steps: [
    ['Fontes', 0],
    ['Processamento', 1.45],
    ['Reconciliação', 4.95],
    ['Consolidação', 6.45],
  ],
};

/** Entrada dos registros na esteira e intervalo entre eles. */
const START = 1.5,
  STAGGER = 0.14,
  /** Duração do percurso de cada registro pelas quatro estações (ver studioToken). */
  TRAVEL = 3.6;
/** Instante em que o registro `i` chega à estação `k` (0 a 3), conforme os quadros-chave. */
const arrival = (i: number, k: number) => START + i * STAGGER + TRAVEL * [0.07, 0.32, 0.57, 0.82][k];
const DETECT = 5.0,
  MERGE = 5.75,
  TABLE = 6.5;

const STATIONS = ['Extração', 'Validação', 'Padronização', 'Reconciliação'];
const quotes = [
  ['PETR4', '37,62', '+0,8%', true],
  ['ITUB4', '39,14', '+1,2%', true],
  ['WEGE3', '48,75', '−0,3%', false],
] as const;
const short = (value: number) => value.toLocaleString('pt-BR');

function Stem({ start }: { start: number }) {
  return (
    <span className="stem">
      <i className="stemGlint" style={delay(start)} />
    </span>
  );
}

function Sources() {
  const custody = (source: string) => records.filter((r) => r.source === source);
  return (
    <div className="sources">
      <article className="source rise" style={delay(0.05)}>
        <header>
          <span>Mercado</span>
          <time>10:32:05</time>
        </header>
        <h5>Cotações</h5>
        <ul className="ledgerRows quotes">
          {quotes.map(([ticker, price, change, up], i) => (
            <li key={ticker}>
              <span>{ticker}</span>
              <span className="tick on" style={delay(0.55 + i * 0.12)}>
                {price}
              </span>
              <span className={up ? 'up' : 'down'}>{change}</span>
            </li>
          ))}
        </ul>
      </article>
      <article className="source rise" style={delay(0.17)}>
        <header>
          <span>CVM</span>
          <time>ITR · 3T</time>
        </header>
        <h5>Demonstrações financeiras</h5>
        <div className="document" aria-hidden="true">
          {[92, 74, 84, 58].map((w, i) => (
            <i key={i} style={{ width: w + '%' }} />
          ))}
        </div>
      </article>
      {(['B3', 'Open Finance'] as const).map((source, k) => (
        <article className="source rise" style={delay(0.29 + k * 0.12)} key={source}>
          <header>
            <span>{source}</span>
            <time>{k ? '10:31' : '10:30'}</time>
          </header>
          <h5>{k ? 'Transações e posições' : 'Posições de custódia'}</h5>
          <ul className="ledgerRows">
            {custody(source).map((row) => (
              <li key={row.id + source} className={row.id === 'A17' ? 'suspect' : undefined}>
                <code>{row.id}</code>
                <span>{row.asset}</span>
                <span>{short(row.value)}</span>
                {row.id === 'A17' && <i className="flag on" style={delay(DETECT)} />}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

function Refinery() {
  return (
    <div className="refinery">
      <div className="stations">
        <i className="rail" />
        <i
          className="rail fill"
          style={{ ...delay(arrival(0, 0)), animationDuration: (arrival(0, 3) - arrival(0, 0)).toFixed(2) + 's' }}
        />
        {STATIONS.map((name, k) => (
          <div key={name} className="station">
            <i className="stationDot" style={delay(arrival(0, k))} />
            <span style={delay(arrival(0, k))}>
              <b>0{k + 1}</b> {name}
            </span>
          </div>
        ))}
      </div>
      <div className="lane">
        {records.map((row, i) => {
          const duplicate = i === 2,
            original = i === 0;
          return (
            <div
              key={i}
              className="token"
              style={{ '--row': i, ...delay(START + i * STAGGER) } as CSSProperties}
            >
              <div
                className={'tokenBody' + (duplicate ? ' merge' : i === 3 ? ' shift' : '')}
                style={duplicate ? delay(MERGE) : i === 3 ? delay(MERGE + 0.35) : undefined}
              >
                <span className="tokenSource">{row.source === 'B3' ? 'B3' : 'OF'}</span>
                <span className="tokenText">
                  <Swap
                    values={[
                      [<code key="raw" className="raw">{row.raw}</code>, 0],
                      [
                        <code key="std">
                          {row.asset}
                          <span className="tokenValue"> {short(row.value)}</span>
                        </code>,
                        arrival(i, 2) + 0.1,
                      ],
                    ]}
                  />
                </span>
                <svg className="check on" style={delay(arrival(i, 1) + 0.15)} viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2.5 6.4L5 8.8 9.6 3.4" />
                </svg>
                {(duplicate || original) && <i className="dupRing" style={delay(DETECT)} />}
                {original && (
                  <b className="mergeBadge on" style={delay(MERGE + 0.4)}>
                    2→1
                  </b>
                )}
              </div>
            </div>
          );
        })}
        <div className="detection rise" style={delay(DETECT + 0.1)}>
          <small>Duplicidade identificada</small>
          <strong>
            <code>A17</code> ITUB4 · {currency(85000)}
          </strong>
          <span>
            Reportada por B3 e Open Finance <em>→ uma posição</em>
          </span>
        </div>
      </div>
    </div>
  );
}

function Ledger() {
  return (
    <div className="ledger">
      <table aria-label="Posições reconciliadas">
        <thead>
          <tr>
            <th>Ativo</th>
            <th>Classe</th>
            <th className="src">Fontes</th>
            <th>Posição</th>
          </tr>
        </thead>
        <tbody>
          {positions.map((row, i) => (
            <tr key={row.id} className="rise" style={delay(TABLE + i * 0.35)}>
              <td>
                <code>{row.id}</code>
                {row.asset}
              </td>
              <td>{row.category}</td>
              <td className="src">
                {row.sources.join(' + ')}
                {row.sources.length > 1 && <span className="merged">consolidado</span>}
              </td>
              <td>{currency(row.value)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={2}>Valor consolidado</th>
            <td className="src" />
            <td>
              <Swap
                values={[
                  [currency(0), 0],
                  ...running.map((value, i) => [currency(value), TABLE + i * 0.35 + 0.15] as const),
                ]}
              />
            </td>
          </tr>
        </tfoot>
      </table>
      <p className="ledgerNote on" style={delay(TABLE + 1.3)}>
        {records.length} registros → {positions.length} posições · soma bruta {currency(gross)} · duplicidade{' '}
        −{currency(gross - total)}
      </p>
    </div>
  );
}

export default function DataEngineeringVisual() {
  return (
    <div className="pipeline">
      <p className="srOnly">
        Cotações, demonstrações financeiras, posições de custódia e movimentações passam por extração, validação,
        padronização e reconciliação. A posição A17, reportada pela B3 e pelo Open Finance, é consolidada uma única
        vez.
      </p>
      <div aria-hidden="true">
        <Sources />
        <div className="stems">
          {[0, 1, 2, 3].map((k) => (
            <Stem key={k} start={0.85 + k * 0.1} />
          ))}
        </div>
        <Refinery />
        <div className="stems single">
          <Stem start={TABLE - 0.35} />
        </div>
      </div>
      <Ledger />
    </div>
  );
}
