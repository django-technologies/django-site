'use client';

import { useState } from 'react';
import { Lines } from './charts';
import { assets } from './data';
import { type portfolio, pct, number } from './model';

export default function Risk({ data }: { data: ReturnType<typeof portfolio> }) {
  const [pair, set] = useState([0, 1]);
  const [a, b] = pair;
  return (
    <div className="risk">
      <div>
        <div className="metrics">
          <span>
            Volatilidade anualizada<strong>{pct(data.volatility)}</strong>
          </span>
          <span>
            Drawdown máximo<strong>{pct(Math.min(...data.drawdown))}</strong>
          </span>
        </div>
        <Lines
          label="Queda em relação ao pico"
          lines={[{ name: 'Drawdown', values: data.drawdown, color: '#b24a39' }]}
        />
        <small>Drawdown em relação ao pico · 252 dias úteis por ano</small>
      </div>
      <div>
        <h4>Correlação e exposição</h4>
        <div className="matrix">
          <span />
          {['RF', 'AÇ', 'FI', 'INT', 'CX'].map((k) => (
            <small key={k}>{k}</small>
          ))}
          {data.correlations.map((row, i) => (
            <div key={i} className="matrixrow">
              <small>
                {['Renda fixa', 'Ações', 'Fundos', 'Exterior', 'Caixa'][i]} {assets[i].weight}%
              </small>
              {row.map((v, j) => (
                <button
                  key={j}
                  onFocus={() => set([i, j])}
                  onMouseEnter={() => set([i, j])}
                  onClick={() => set([i, j])}
                  aria-label={assets[i].position + ' e ' + assets[j].position + ' ' + number(v)}
                  aria-describedby="correlation-value"
                  aria-pressed={i === a && j === b}
                  style={{
                    background:
                      v < 0
                        ? 'rgba(199,109,75,' + (0.1 - 0.6 * v).toFixed(3) + ')'
                        : `rgba(81,190,90,${(0.09 + 0.72 * v).toFixed(3)})`,
                  }}
                >
                  {number(v, 2)}
                </button>
              ))}
            </div>
          ))}
        </div>
        <small role="tooltip" id="correlation-value">
          {assets[a].position} × {assets[b].position} · {number(data.correlations[a][b], 3)}
        </small>
      </div>
    </div>
  );
}
