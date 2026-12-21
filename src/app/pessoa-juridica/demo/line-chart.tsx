'use client';

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { dayMonth, monthYear, readableDate } from './format';
import { useSize } from './use-size';

export type ChartSeries = {
  id: string;
  name: string;
  color: string;
  values: readonly number[];
  /** Série principal: traço mais espesso, área sob a curva e primeira no tooltip. */
  emphasis?: boolean;
  dashed?: boolean;
};

export type ChartMarker = { index: number; label: string };
export type ChartBand = { from: number; to: number; label: string };
export type ChartPoint = { index: number; series: string; label: string };

/** Passo "redondo" (1, 2, 2,5 ou 5 × 10ⁿ) para cerca de `wanted` intervalos. */
export function niceStep(span: number, wanted: number) {
  const raw = span / Math.max(1, wanted);
  const power = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  return ([1, 2, 2.5, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
}

/** Marcações do eixo de datas: dias em janelas curtas, meses nas demais. */
export function dateTicks(dates: readonly string[], width: number): [number, string][] {
  if (dates.length < 2) return [];
  const spanDays = (Date.parse(dates[dates.length - 1]) - Date.parse(dates[0])) / 864e5;
  if (spanDays <= 45) {
    const every = Math.max(1, Math.round(dates.length / Math.max(2, Math.floor(width / 64))));
    return dates
      .map((d, i) => [i, dayMonth(d)] as [number, string])
      .filter(([i]) => i % every === 0 && i < dates.length - 2);
  }
  const firsts = dates
    .map((d, i) => [i, d] as const)
    .filter(([i, d]) => i > 0 && d.slice(5, 7) !== dates[i - 1].slice(5, 7));
  const capacity = Math.max(2, Math.floor(width / 60));
  const every = Math.max(1, Math.ceil(firsts.length / capacity));
  return firsts.filter((_, k) => k % every === 0).map(([i, d]) => [i, monthYear(d)]);
}

type Props = {
  dates: readonly string[];
  series: readonly ChartSeries[];
  /** Valor no tooltip. */
  format: (value: number) => string;
  /** Rótulo do eixo vertical. */
  axis: (value: number) => string;
  /** Descrição acessível do gráfico. */
  label: string;
  /** Inclui o zero na escala e destaca a linha de base. */
  zero?: boolean;
  markers?: readonly ChartMarker[];
  bands?: readonly ChartBand[];
  points?: readonly ChartPoint[];
  /** Cabeçalho do tooltip para o índice (padrão: data por extenso). */
  heading?: (index: number) => string;
  /** Marcações do eixo horizontal (padrão: por data). */
  ticks?: (width: number) => [number, string][];
  /** Linha adicional no tooltip. */
  extra?: (index: number) => ReactNode;
  /** Área preenchida da série principal até o zero (ex.: drawdown). */
  fillToZero?: boolean;
  /** Chave que dispara a animação de entrada ao mudar (ex.: período). */
  revealKey?: string;
  className?: string;
};

const PAD = { top: 12, right: 14, bottom: 22 };

/**
 * Gráfico de linhas genérico da demonstração: várias séries, tooltip compartilhado, cursor
 * vertical, marcadores, faixas destacadas e navegação pelo teclado.
 */
export function LineChart({
  dates,
  series,
  format,
  axis,
  label,
  zero,
  markers = [],
  bands = [],
  points = [],
  heading = (i) => readableDate(dates[i]),
  ticks,
  extra,
  fillToZero,
  revealKey,
  className,
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const size = useSize(box);
  const [active, setActive] = useState<number | null>(null);
  const count = dates.length;

  const geometry = useMemo(() => {
    if (!size || size.width < 60 || size.height < 60) return null;
    const { width: w, height: h, fontSize } = size;
    let min = Infinity,
      max = -Infinity;
    for (const s of series)
      for (const v of s.values) {
        if (v < min) min = v;
        if (v > max) max = v;
      }
    if (zero) {
      min = Math.min(min, 0);
      max = Math.max(max, 0);
    }
    if (!Number.isFinite(min)) {
      min = 0;
      max = 1;
    }
    if (max - min < 1e-9) {
      max += 0.01;
      min -= 0.01;
    }
    const step = niceStep(max - min, h < 170 ? 3 : 4);
    const lo = Math.floor(min / step + 1e-9) * step;
    const hi = Math.ceil(max / step - 1e-9) * step;
    const yTicks: number[] = [];
    for (let v = lo; v <= hi + step / 2; v += step) yTicks.push(Math.abs(v) < step / 1e6 ? 0 : v);
    const longest = Math.max(...yTicks.map((t) => axis(t).length));
    const axisPx = Math.max(10, Math.min(11.5, fontSize * 0.82));
    const left = Math.ceil(longest * axisPx * 0.6 + 12);
    const x = (i: number) => left + (count < 2 ? 0 : (i / (count - 1)) * (w - left - PAD.right));
    const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * (h - PAD.top - PAD.bottom);
    const paths = series.map((s) => s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(''));
    const main = series.find((s) => s.emphasis);
    let area: string | null = null;
    if (main) {
      const base = zero || fillToZero ? y(0) : h - PAD.bottom;
      area = `${paths[series.indexOf(main)]}L${x(count - 1).toFixed(1)} ${base}L${x(0).toFixed(1)} ${base}Z`;
    }
    return {
      w,
      h,
      x,
      y,
      left,
      yTicks,
      axisPx,
      paths,
      area,
      xTicks: (ticks ?? ((width: number) => dateTicks(dates, width)))(w - left),
    };
  }, [size, series, zero, axis, count, fillToZero, ticks, dates]);

  function locate(e: PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    setActive(Math.max(0, Math.min(count - 1, Math.round(ratio * (count - 1)))));
  }
  function onKey(e: KeyboardEvent) {
    const step = e.shiftKey ? 10 : 1;
    const current = active ?? count - 1;
    const next =
      e.key === 'ArrowLeft'
        ? current - step
        : e.key === 'ArrowRight'
          ? current + step
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? count - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    setActive(Math.max(0, Math.min(count - 1, next)));
  }

  const ordered = [...series].sort((a, b) => Number(!!b.emphasis) - Number(!!a.emphasis));
  const side =
    geometry && active !== null
      ? geometry.w - geometry.x(active) >= 14.5 * (size?.fontSize ?? 13)
        ? 'right'
        : geometry.x(active) >= 14.5 * (size?.fontSize ?? 13)
          ? 'left'
          : 'center'
      : 'right';

  return (
    <div
      className={'wd-chart wd-line-chart' + (className ? ' ' + className : '')}
      ref={box}
      tabIndex={0}
      role="group"
      aria-label={label + ' Use as setas para percorrer as datas.'}
      onKeyDown={onKey}
      onBlur={() => setActive(null)}
    >
      {geometry && (
        <svg width={geometry.w} height={geometry.h} aria-hidden="true">
          {bands.map((b) => (
            <g key={b.label}>
              <rect
                x={geometry.x(b.from)}
                width={Math.max(1, geometry.x(b.to) - geometry.x(b.from))}
                y={PAD.top}
                height={geometry.h - PAD.top - PAD.bottom}
                className="wd-band-area"
              />
            </g>
          ))}
          {geometry.yTicks.map((t) => (
            <g key={t}>
              <line
                x1={geometry.left}
                x2={geometry.w - PAD.right}
                y1={geometry.y(t)}
                y2={geometry.y(t)}
                className={zero && t === 0 ? 'wd-grid wd-grid-zero' : 'wd-grid'}
              />
              <text
                x={geometry.left - 8}
                y={geometry.y(t) + geometry.axisPx * 0.35}
                textAnchor="end"
                className="wd-axis"
                style={{ fontSize: geometry.axisPx }}
              >
                {axis(t)}
              </text>
            </g>
          ))}
          {geometry.xTicks.map(([i, text]) => (
            <text
              key={i}
              x={Math.min(Math.max(geometry.x(i), geometry.left + 14), geometry.w - PAD.right - 14)}
              y={geometry.h - 6}
              textAnchor="middle"
              className="wd-axis"
              style={{ fontSize: geometry.axisPx }}
            >
              {text}
            </text>
          ))}
          <g className="wd-reveal" key={revealKey}>
            {geometry.area && <path d={geometry.area} className="wd-area" data-tone={fillToZero ? 'down' : undefined} />}
            {series.map((s, k) => (
              <path
                key={s.id}
                d={geometry.paths[k]}
                className="wd-series"
                stroke={s.color}
                strokeWidth={s.emphasis ? 2.2 : 1.4}
                strokeDasharray={s.dashed ? '4 3' : undefined}
                opacity={s.emphasis ? 1 : 0.85}
              />
            ))}
          </g>
          {markers.map((m) => (
            <g key={m.label + m.index} className="wd-marker">
              <line x1={geometry.x(m.index)} x2={geometry.x(m.index)} y1={PAD.top} y2={geometry.h - PAD.bottom} />
              <text
                x={geometry.x(m.index) + (geometry.x(m.index) > geometry.w * 0.7 ? -5 : 5)}
                y={PAD.top + geometry.axisPx}
                textAnchor={geometry.x(m.index) > geometry.w * 0.7 ? 'end' : 'start'}
                style={{ fontSize: geometry.axisPx }}
              >
                {m.label}
              </text>
            </g>
          ))}
          {points.map((p) => {
            const s = series.find((x) => x.id === p.series);
            if (!s) return null;
            return (
              <circle
                key={p.label}
                cx={geometry.x(p.index)}
                cy={geometry.y(s.values[p.index])}
                r="4"
                className="wd-point"
                stroke={s.color}
              />
            );
          })}
          {active !== null && (
            <g>
              <line
                x1={geometry.x(active)}
                x2={geometry.x(active)}
                y1={PAD.top}
                y2={geometry.h - PAD.bottom}
                className="wd-cursor"
              />
              {series.map((s) => (
                <circle
                  key={s.id}
                  cx={geometry.x(active)}
                  cy={geometry.y(s.values[active])}
                  r={s.emphasis ? 4 : 3}
                  className="wd-mdot"
                  stroke={s.color}
                />
              ))}
            </g>
          )}
          <rect
            x={geometry.left}
            y={PAD.top}
            width={Math.max(0, geometry.w - geometry.left - PAD.right)}
            height={Math.max(0, geometry.h - PAD.top - PAD.bottom)}
            fill="transparent"
            className="wd-hit"
            onPointerMove={locate}
            onPointerDown={locate}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
          />
        </svg>
      )}
      {geometry && active !== null && (
        <div className="wd-tooltip wd-tooltip-multi" style={{ left: geometry.x(active), top: PAD.top }} data-side={side} data-low="true">
          <span>{heading(active)}</span>
          <ul>
            {ordered.map((s) => (
              <li key={s.id} data-main={s.emphasis || undefined}>
                <i style={{ background: s.color }} />
                {s.name}
                <b>{format(s.values[active])}</b>
              </li>
            ))}
          </ul>
          {extra?.(active)}
        </div>
      )}
      <p className="wd-sr" aria-live="polite">
        {active !== null ? `${heading(active)}: ${ordered.map((s) => `${s.name} ${format(s.values[active])}`).join(', ')}` : ''}
      </p>
    </div>
  );
}
