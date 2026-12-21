'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { Lines, Allocation } from './charts';
import { assets } from './data';
import { portfolio, pct, number } from './model';

const tabs = ['Rentabilidade', 'Alocação', 'Risco', 'Atribuição'];

const Risk = dynamic(() => import('./risk'), {
  loading: () => <p role="status">Calculando indicadores…</p>,
});

export default function Analytics() {
  const [tab, select] = useState(0);
  const [period, setPeriod] = useState(12);
  const data = useMemo(() => portfolio(period), [period]);
  const scale = 48 / Math.max(...data.contributions.map(Math.abs));
  return (
    <div className="panel analytics">
      <div className="bar">
        <h3>Carteira 047</h3>
        <small>Dados ilustrativos · Carteira e índices simulados</small>
      </div>
      <div className="tabs" role="tablist" aria-label="Análise da carteira">
        {tabs.map((name, i) => (
          <button
            role="tab"
            key={name}
            id={'tab-' + i}
            aria-selected={tab === i}
            tabIndex={tab === i ? 0 : -1}
            aria-controls="analysis"
            onClick={() => select(i)}
            onKeyDown={(e) => {
              if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
              e.preventDefault();
              const next =
                e.key === 'Home' ? 0 : e.key === 'End' ? 3 : (i + (e.key === 'ArrowRight' ? 1 : 3)) % 4;
              select(next);
              document.getElementById('tab-' + next)?.focus();
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div id="analysis" role="tabpanel" aria-labelledby={'tab-' + tab} key={tab} className="enter">
        {tab === 0 && (
          <>
            <div className="bar">
              <div className="metrics">
                {data.lines.map((l) => (
                  <span key={l.name}>
                    <i style={{ background: l.color }} />
                    {l.name}
                    <strong>{pct(l.values[l.values.length - 1])}</strong>
                  </span>
                ))}
              </div>
              <div className="switch">
                {[1, 3, 6, 12, 24].map((p) => (
                  <button key={p} aria-pressed={p === period} onClick={() => setPeriod(p)}>
                    {p}M
                  </button>
                ))}
              </div>
            </div>
            <Lines key={period} label="Rentabilidade acumulada" months={period} lines={data.lines} />
            <small>
              Rentabilidade acumulada · Todas as séries começam em 0% no período selecionado.
            </small>
          </>
        )}
        {tab === 1 && (
          <>
            <h4>Posições atuais · R$ 4.500.000</h4>
            <Allocation amount={4500000} />
          </>
        )}
        {tab === 2 && (
          <>
            <h4>Risco · Período de {period}M</h4>
            <Risk key={period} data={data} />
          </>
        )}
        {tab === 3 && (
          <>
            <div className="bar">
              <h4>Contribuição em pontos percentuais · {period}M</h4>
              <strong>Retorno total {pct(data.total)}</strong>
            </div>
            {data.contributions.map((v, i) => (
              <div key={i} className="contribution">
                <span>{assets[i].position}</span>
                <div>
                  <span
                    style={{
                      left: (v < 0 ? 50 + v * scale : 50) + '%',
                      width: Math.abs(v) * scale + '%',
                      background: v < 0 ? '#ba5940' : '#298544',
                    }}
                  />
                </div>
                <b title={number(v, 5) + ' p.p.'}>
                  {v > 0 ? '+' : ''}
                  {number(v)} p.p.
                </b>
              </div>
            ))}
            <small>
              Pesos constantes com rebalanceamento diário. Valores exibidos com arredondamento.
            </small>
          </>
        )}
      </div>
    </div>
  );
}
