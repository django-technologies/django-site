'use client';

import { useState } from 'react';
import { TOTAL, allocationTotals } from './data';
import { HIDDEN, millions, money, share as formatShare } from './format';

export type Slice = { id: string; name: string; color: string; value: number };

const consolidated: readonly Slice[] = allocationTotals();
const R = 38;
const CIRCUMFERENCE = 2 * Math.PI * R;
const GAP = 0.9;

/**
 * Rosca de alocação: cursor, foco ou toque destacam uma classe e atualizam o centro.
 * Com `onSelect`, o clique filtra (a classe escolhida fica destacada até ser desmarcada).
 */
export function AllocationChart({
  hidden,
  slices = consolidated,
  total = TOTAL,
  selected = null,
  onSelect,
  label = 'Alocação por classe de ativo',
}: {
  hidden: boolean;
  slices?: readonly Slice[];
  total?: number;
  selected?: string | null;
  onSelect?: (id: string) => void;
  label?: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const activeId = hover ?? (onSelect ? selected : pinned);
  const segments = slices.map((s, i) => ({
    ...s,
    share: (s.value / total) * 100,
    length: (s.value / total) * CIRCUMFERENCE,
    offset: (slices.slice(0, i).reduce((sum, x) => sum + x.value, 0) / total) * CIRCUMFERENCE,
  }));
  const current = segments.find((s) => s.id === activeId) ?? null;
  const choose = (id: string) => (onSelect ? onSelect(id) : setPinned(pinned === id ? null : id));

  return (
    <div className="wd-allocation" onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}>
      <div className="wd-donut">
        <div className="wd-donut-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r={R} className="wd-donut-track" />
            {segments.map((s) => (
              <circle
                key={s.id}
                cx="50"
                cy="50"
                r={R}
                stroke={s.color}
                className="wd-segment"
                data-active={activeId === s.id || undefined}
                data-dim={(activeId !== null && activeId !== s.id) || undefined}
                strokeDasharray={`${Math.max(0, s.length - GAP)} ${CIRCUMFERENCE}`}
                strokeDashoffset={-s.offset}
                transform="rotate(-90 50 50)"
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(s.id)}
                onClick={() => choose(s.id)}
              />
            ))}
          </svg>
          <div className="wd-donut-center" aria-live="polite">
            <small>{current ? current.name : 'Patrimônio'}</small>
            <strong>{hidden ? 'R$ ' + HIDDEN : millions(current ? current.value : total)}</strong>
            <span>{current ? formatShare(current.share) + ' do total' : '100% alocado'}</span>
          </div>
        </div>
      </div>
      <ul className="wd-legend" aria-label={label}>
        {segments.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              aria-pressed={onSelect ? selected === s.id : pinned === s.id}
              aria-label={`${s.name}: ${formatShare(s.share)}${hidden ? '' : ', ' + money(s.value)}${
                onSelect ? (selected === s.id ? '. Remover filtro' : '. Filtrar posições') : ''
              }`}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(s.id)}
              onFocus={() => setHover(s.id)}
              onBlur={() => setHover(null)}
              onClick={() => choose(s.id)}
            >
              <i style={{ background: s.color }} />
              <span>{s.name}</span>
              <b>{formatShare(s.share)}</b>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
