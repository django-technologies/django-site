'use client';

import { useState } from 'react';
import { assets } from './data';
import { number, pct, money } from './model';

type Line = { name: string; color: string; values: number[] };

export function Lines({
  lines,
  mode = 'return',
  months = 12,
  label,
}: {
  lines: Line[];
  mode?: 'return' | 'balance' | 'event';
  months?: number;
  label: string;
}) {
  const [cursor, setCursor] = useState<number | null>(null);
  const values = lines.flatMap((l) => l.values);
  const end = lines[0].values.length - 1;
  const high = Math.max(...values),
    low = Math.min(...values);
  const x = (i: number) => (i / end) * 1000;
  const y = (v: number) => 12 + (216 * (high - v)) / (high - low || 1);
  const format = (v: number) => (mode === 'balance' ? money(v) : pct(v, mode === 'event' ? 1 : 2));
  function time(i: number) {
    if (mode === 'event') {
      const minutes = 595 + 5 * i;
      return Math.floor(minutes / 60) + 'h' + String(minutes % 60).padStart(2, '0');
    }
    return i === 0 ? 'Início' : i === end ? 'Fim' : 'Dia ' + i;
  }
  const selected = cursor === null ? end : Math.min(end, cursor);
  return (
    <div className="linechart" role="group" aria-label={label}>
      <div className="plot">
        {[0, 1, 2, 3, 4].map((i) => {
          const value = high - ((high - low) * i) / 4;
          return (
            <span className="tick" key={i} style={{ top: 5 + i * 22.5 + '%' }}>
              {mode === 'balance' ? number(value / 1e6, 1) + ' mi' : pct(value, 1)}
            </span>
          );
        })}
        <svg viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
          {mode === 'balance' && (
            <>
              <defs>
                <linearGradient id="wealth-area" x2="0" y2="1">
                  <stop stopColor="#51d63b" stopOpacity=".31" />
                  <stop offset="1" stopColor="#51d63b" stopOpacity=".01" />
                </linearGradient>
              </defs>
              <polygon
                fill="url(#wealth-area)"
                points={
                  '0,240 ' +
                  lines[0].values.map((v, i) => x(i).toFixed(2) + ',' + y(v).toFixed(2)).join(' ') +
                  ' 1000,240'
                }
              />
            </>
          )}
          {lines.map((l) => (
            <polyline
              key={l.name}
              points={l.values.map((v, i) => x(i).toFixed(2) + ',' + y(v).toFixed(2)).join(' ')}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              stroke={l.color}
              strokeWidth="2"
              fill="none"
            />
          ))}
          {mode === 'event' && (
            <path d="M333 0V240" stroke="#ddd" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
          )}
        </svg>
        {mode === 'event' && <small className="eventmark">10h15 · Divulgação</small>}
        {cursor !== null && (
          <div className="guide" style={{ left: x(selected) / 10 + '%' }}>
            {lines.map((l) => (
              <i key={l.name} style={{ top: y(l.values[selected]) / 2.4 + '%', background: l.color }} />
            ))}
          </div>
        )}
        <input
          aria-label={label + ' — explorar valores'}
          type="range"
          min="0"
          max={end}
          value={selected}
          aria-valuetext={
            time(selected) + ' ' + lines.map((l) => l.name + ' ' + format(l.values[selected])).join(', ')
          }
          onChange={(e) => setCursor(+e.target.value)}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse')
              setCursor(
                Math.min(
                  end,
                  Math.max(
                    0,
                    Math.round(
                      ((e.clientX - e.currentTarget.getBoundingClientRect().left) /
                        e.currentTarget.clientWidth) *
                        end,
                    ),
                  ),
                ),
              );
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setCursor(null);
          }}
          onBlur={() => setCursor(null)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setCursor(null);
          }}
        />
        {cursor !== null && (
          <div role="tooltip" className="tip" style={{ [selected > end / 2 ? 'right' : 'left']: '4%' }}>
            {time(selected)}
            {lines.map((l) => (
              <div key={l.name}>
                {l.name} · {format(l.values[selected])}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="axis">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i}>
            {mode === 'event'
              ? time(i * 3)
              : i === 0
                ? 'Início'
                : months < 6
                  ? 'D' + Math.round((i * end) / 4)
                  : number((i * months) / 4, months === 6 && i % 2 ? 1 : 0) + 'M'}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Allocation({ amount, compact = false }: { amount: number; compact?: boolean }) {
  const [active, set] = useState<number | null>(null);
  const item = active === null ? null : assets[active];
  return (
    <div className={compact ? 'allocation compact' : 'allocation'} onMouseLeave={() => set(null)}>
      <div className="donut">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {assets.map((a, i) => (
            <circle
              key={a.name}
              cx="60"
              cy="60"
              r="47"
              fill="none"
              pathLength="100"
              transform="rotate(-90 60 60)"
              stroke={a.color}
              strokeWidth={active === i ? 20 : 15}
              strokeDasharray={`${a.weight - 0.4} ${100 - a.weight + 0.4}`}
              strokeDashoffset={-assets.slice(0, i).reduce((s, a) => s + a.weight, 0)}
              onMouseEnter={() => set(i)}
              onClick={() => set(i)}
            />
          ))}
        </svg>
        <strong>
          {item ? item.weight : 100}%
          <small>{item ? money((amount * item.weight) / 100) : 'Total'}</small>
        </strong>
      </div>
      <table>
        <caption className="sr-only">Composição por classe de ativos</caption>
        <tbody>
          {assets.map((a, i) => (
            <tr
              key={a.name}
              data-active={active === i}
              onMouseEnter={() => set(i)}
              onClick={() => set(i)}
            >
              <td>
                <button aria-pressed={active === i} onFocus={() => set(i)} onClick={() => set(i)}>
                  <i style={{ background: a.color }} />
                  {a.name}
                </button>
                {!compact && <small>{a.position}</small>}
              </td>
              <td>{a.weight}%</td>
              {!compact && <td>{money((amount * a.weight) / 100)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
