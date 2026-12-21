'use client';

import { useState } from 'react';
import { incomes, uses, months } from './data';
import { cash, money, pct, cashBand } from './model';

export default function CashFlow() {
  const [month, setMonth] = useState(2);
  const [selected, setSelected] = useState([1, 7]);
  const m = cash(month);
  const columns = [m.incoming, m.outgoing];
  const labels = [incomes, uses];
  const [side, index] = selected;
  const amount = columns[side][index];
  const summary = [m.total, m.expenses, m.outgoing[7], m.outgoing[8]];
  const bands = columns.map((values, c) => values.map((_, i) => cashBand(values, i, c)));
  return (
    <div className="panel cash">
      <div className="bar">
        <h3>Orçamento mensal</h3>
        <div className="switch">
          {months.map(({ name }, i) => (
            <button
              key={name}
              aria-pressed={month === i}
              onClick={() => {
                setMonth(i);
                setSelected([1, 7]);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="metrics">
        {['Entradas', 'Despesas', 'Aportes', 'Saldo disponível'].map((label, i) => (
          <span key={label}>
            {label}
            <strong>{money(summary[i])}</strong>
          </span>
        ))}
      </div>
      <div className="sankey">
        {columns.map((values, c) => (
          <div className={c ? 'out' : 'in'} key={c}>
            {values.map((v, i) => (
              <button
                key={i}
                style={{ top: bands[c][i].center }}
                aria-pressed={side === c && index === i}
                onFocus={() => setSelected([c, i])}
                onClick={() => setSelected([c, i])}
                onMouseEnter={() => setSelected([c, i])}
              >
                {labels[c][i]}
                <small>{money(v)}</small>
              </button>
            ))}
          </div>
        ))}
        <svg viewBox="0 0 600 450" preserveAspectRatio="none" aria-hidden="true">
          {columns.map((values, c) =>
            values.map((v, i) => {
              const color = c === 0 ? '#548f79' : i === 7 ? '#36b630' : i === 8 ? '#157453' : '#8b9d96';
              return (
                <path
                  key={i}
                  d={bands[c][i].path}
                  fill={color}
                  opacity={side !== c ? 0.53 : index === i ? 1 : 0.21}
                  onMouseEnter={() => setSelected([c, i])}
                  onClick={() => setSelected([c, i])}
                >
                  <title>{[labels[c][i], money(v), pct((v / m.total) * 100)].join(' · ')}</title>
                </path>
              );
            }),
          )}
          <rect x="296" y="117" width="8" height="216" fill="#154936" />
        </svg>
      </div>
      <div className="bar readout">
        <strong aria-live="polite">
          {labels[side][index]} · {money(amount)} · {pct((100 * amount) / m.total, 1)}
        </strong>
        <span>Capacidade de poupança · {money(m.savings)}</span>
      </div>
      <small>
        Dados ilustrativos · A poupança considera receitas menos despesas de consumo. Retiradas e aportes
        são transferências de patrimônio.
      </small>
      <div className="trend">
        {months.map(({ name }, i) => {
          const v = cash(i);
          return (
            <div key={name}>
              <small>{name} · Poupança</small>
              <b>{money(v.savings)}</b>
              <div style={{ width: (100 * v.savings) / 20000 + '%' }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
