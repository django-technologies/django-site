'use client';

import { useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { PERIODS, periodSummary, type PeriodId } from './data';
import { HIDDEN, axisMillions, dayMonth, money, monthYear, readableDate, signedPercent } from './format';
import { useSize } from './use-size';

const PAD = { top: 10, right: 12, bottom: 22, left: 50 };

/** Escala "redonda" para o eixo monetário, com 3 a 5 linhas de grade. */
function niceTicks(min: number, max: number, wanted: number) {
  const span = max - min;
  const steps = [1, 2, 2.5, 5, 10, 20, 25, 50].map((s) => s * 1e6);
  const step = steps.find((s) => span / s <= wanted) ?? 100e6;
  const from = Math.floor(min / step) * step;
  const to = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = from; v <= to + 1; v += step) ticks.push(v);
  return ticks;
}

/** Datas do eixo horizontal conforme o período. */
function dateTicks(dates: readonly string[], period: PeriodId, width: number) {
  if (period === '1M') {
    const every = Math.max(1, Math.round(dates.length / Math.max(2, Math.floor(width / 70))));
    return dates.map((d, i) => [i, dayMonth(d)] as const).filter(([i]) => i % every === 0 && i < dates.length - 2);
  }
  const months = PERIODS.find((p) => p.id === period)!.months;
  const firsts = dates
    .map((d, i) => [i, d] as const)
    .filter(([i, d]) => i > 0 && d.slice(5, 7) !== dates[i - 1].slice(5, 7));
  const capacity = Math.max(2, Math.floor(width / 62));
  const every = Math.max(1, Math.ceil(Math.min(months, firsts.length) / capacity));
  return firsts.filter((_, k) => k % every === 0).map(([i, d]) => [i, monthYear(d)] as const);
}

/** Lado do tooltip conforme o espaço disponível (largura estimada de ~13em). */
function tooltipSide(x: number, width: number, fontSize: number) {
  const needed = 13 * fontSize;
  if (width - x >= needed) return 'right';
  if (x >= needed) return 'left';
  return 'center';
}

export function PerformanceChart({ period, hidden }: { period: PeriodId; hidden: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const size = useSize(box);
  const [active, setActive] = useState<number | null>(null);
  const clipId = useId();
  const summary = periodSummary(period);
  const points = summary.points;

  const geometry = useMemo(() => {
    if (!size || size.width < 40 || size.height < 40) return null;
    const points = periodSummary(period).points;
    const w = size.width,
      h = size.height;
    const values = points.map((p) => p.value);
    const min = Math.min(...values),
      max = Math.max(...values);
    const margin = (max - min) * 0.08;
    const ticks = niceTicks(min - margin, max + margin, h < 150 ? 3 : 4);
    const lo = ticks[0],
      hi = ticks[ticks.length - 1];
    const x = (i: number) => PAD.left + (i / (points.length - 1)) * (w - PAD.left - PAD.right);
    const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * (h - PAD.top - PAD.bottom);
    const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
    const area = `${line}L${x(points.length - 1).toFixed(1)} ${h - PAD.bottom}L${PAD.left} ${h - PAD.bottom}Z`;
    return { w, h, x, y, ticks, line, area, dates: dateTicks(points.map((p) => p.date), period, w) };
  }, [size, period]);

  function locate(e: PointerEvent<SVGRectElement>) {
    if (!geometry) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    setActive(Math.max(0, Math.min(points.length - 1, Math.round(ratio * (points.length - 1)))));
  }
  function onKey(e: KeyboardEvent) {
    const step = e.shiftKey ? 10 : 1;
    const current = active ?? points.length - 1;
    const next =
      e.key === 'ArrowLeft'
        ? current - step
        : e.key === 'ArrowRight'
          ? current + step
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? points.length - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    setActive(Math.max(0, Math.min(points.length - 1, next)));
  }

  const point = active === null ? null : points[active];
  const label = `Evolução patrimonial em ${PERIODS.find((p) => p.id === period)!.label}: de ${
    hidden ? 'valor oculto' : money(summary.startValue)
  } em ${readableDate(summary.start)} para ${hidden ? 'valor oculto' : money(summary.endValue)} em ${readableDate(
    summary.end,
  )}. Use as setas para percorrer as datas.`;

  return (
    <div
      className="wd-chart"
      ref={box}
      tabIndex={0}
      role="group"
      aria-label={label}
      onKeyDown={onKey}
      onBlur={() => setActive(null)}
    >
      {geometry && (
        <svg width={geometry.w} height={geometry.h} aria-hidden="true">
          <defs>
            <linearGradient id={clipId + 'fill'} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2f9e44" stopOpacity=".16" />
              <stop offset="1" stopColor="#2f9e44" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {geometry.ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={geometry.w - PAD.right}
                y1={geometry.y(t)}
                y2={geometry.y(t)}
                className="wd-grid"
              />
              <text x={PAD.left - 8} y={geometry.y(t) + 3.5} textAnchor="end" className="wd-axis">
                {hidden ? '•••' : axisMillions(t)}
              </text>
            </g>
          ))}
          {geometry.dates.map(([i, text]) => (
            <text key={i} x={geometry.x(i)} y={geometry.h - 6} textAnchor="middle" className="wd-axis">
              {text}
            </text>
          ))}
          <g className="wd-reveal" key={period}>
            <path d={geometry.area} fill={`url(#${clipId}fill)`} />
            <path d={geometry.line} className="wd-line" />
          </g>
          {point && active !== null && (
            <g>
              <line
                x1={geometry.x(active)}
                x2={geometry.x(active)}
                y1={PAD.top}
                y2={geometry.h - PAD.bottom}
                className="wd-cursor"
              />
              <circle cx={geometry.x(active)} cy={geometry.y(point.value)} r="4" className="wd-dot" />
            </g>
          )}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={Math.max(0, geometry.w - PAD.left - PAD.right)}
            height={Math.max(0, geometry.h - PAD.top - PAD.bottom)}
            fill="transparent"
            className="wd-hit"
            onPointerMove={locate}
            onPointerDown={locate}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
          />
        </svg>
      )}
      {geometry && point && active !== null && (
        <div
          className="wd-tooltip"
          style={{
            left: geometry.x(active),
            top: geometry.y(point.value),
          }}
          data-side={tooltipSide(geometry.x(active), geometry.w, size?.fontSize ?? 13)}
          data-low={geometry.y(point.value) < 60 ? 'true' : undefined}
        >
          <span>{readableDate(point.date)}</span>
          <strong>{hidden ? 'R$ ' + HIDDEN : money(point.value)}</strong>
          <small>
            Variação patrimonial {signedPercent(point.value / summary.startValue - 1)}
          </small>
        </div>
      )}
      <p className="wd-sr" aria-live="polite">
        {point ? `${readableDate(point.date)}: ${hidden ? 'valor oculto' : money(point.value)}` : ''}
      </p>
    </div>
  );
}
