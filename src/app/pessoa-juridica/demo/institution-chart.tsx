'use client';

import { institutionBreakdown, type InstitutionGroupId } from './data';
import { HIDDEN, millions, money, share } from './format';

/** Barras horizontais com o patrimônio do cliente por instituição; o clique filtra as posições. */
export function InstitutionChart({
  clientId,
  total,
  hidden,
  selected,
  onSelect,
}: {
  clientId: string;
  total: number;
  hidden: boolean;
  selected: InstitutionGroupId | null;
  onSelect: (id: InstitutionGroupId) => void;
}) {
  const rows = institutionBreakdown(clientId);
  const named = rows.filter((r) => r.id !== 'outras').sort((a, b) => b.value - a.value);
  const ordered = [...named, ...rows.filter((r) => r.id === 'outras')];
  const max = Math.max(...ordered.map((r) => r.value));
  return (
    <ul className="wd-bars" aria-label="Patrimônio por instituição">
      {ordered.map((r) => {
        const pct = (r.value / total) * 100;
        return (
          <li key={r.id}>
            <button
              type="button"
              aria-pressed={selected === r.id}
              data-dim={(selected !== null && selected !== r.id) || undefined}
              aria-label={`${r.name}: ${share(pct)}${hidden ? '' : ', ' + money(r.value)}. ${
                selected === r.id ? 'Remover filtro' : 'Filtrar posições'
              }`}
              onClick={() => onSelect(r.id)}
            >
              <span className="wd-bar-name">{r.name}</span>
              <span className="wd-bar-track" aria-hidden="true">
                <i style={{ width: `${(r.value / max) * 100}%` }} data-other={r.id === 'outras' || undefined} />
              </span>
              <span className="wd-bar-value">{hidden ? 'R$ ' + HIDDEN : millions(r.value)}</span>
              <b>{share(pct)}</b>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
