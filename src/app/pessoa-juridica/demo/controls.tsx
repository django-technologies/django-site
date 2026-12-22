'use client';

import type { ReactNode } from 'react';
import { PERIODS, type PeriodId } from './data';
import { Icon } from './icons';
import { useDemo } from './state';

/** "Último mês" / "Últimos 3 meses". */
export const periodPhrase = (period: PeriodId) =>
  period === '1M' ? 'Último mês' : 'Últimos ' + PERIODS.find((p) => p.id === period)!.label;

/** Move o foco e a seleção com as setas dentro de um grupo (rádio ou abas). */
function arrowStep(key: string) {
  return key === 'ArrowRight' || key === 'ArrowDown' ? 1 : key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 0;
}

/** Seletor compacto de opções exclusivas (mesma aparência do seletor de período). */
export function Choice<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { id: T; label: string; title?: string }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
}) {
  return (
    <div className="wd-periods" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          aria-label={o.title}
          title={o.title}
          tabIndex={value === o.id ? 0 : -1}
          onClick={() => onChange(o.id)}
          onKeyDown={(e) => {
            const delta = arrowStep(e.key);
            if (!delta) return;
            e.preventDefault();
            const i = options.findIndex((x) => x.id === value);
            const k = (i + delta + options.length) % options.length;
            onChange(options[k].id);
            (e.currentTarget.parentElement?.children[k] as HTMLElement)?.focus();
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Abas internas de uma funcionalidade (padrão WAI-ARIA: setas, Home e End). */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  idPrefix,
}: {
  tabs: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  idPrefix: string;
}) {
  return (
    <div className="wd-tabs" role="tablist" aria-label={label}>
      {tabs.map((t, i) => (
        <button
          key={t.id}
          id={`${idPrefix}-tab-${t.id}`}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          aria-controls={`${idPrefix}-panel`}
          tabIndex={value === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => {
            let k = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
            const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (delta) k = (i + delta + tabs.length) % tabs.length;
            if (k < 0) return;
            e.preventDefault();
            onChange(tabs[k].id);
            (e.currentTarget.parentElement?.children[k] as HTMLElement)?.focus();
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** Cabeçalho padrão das funcionalidades. */
export function PageHead({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <header className="wd-page-head">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {children}
    </header>
  );
}

/** Badge, seletor de período e controle de ocultação de valores (compartilhados entre as telas). */
export function PageControls({ periods = true, money = true, children }: { periods?: boolean; money?: boolean; children?: ReactNode }) {
  const { state, dispatch } = useDemo();
  const { period, hidden } = state;
  return (
    <div className="wd-controls">
      <span className="wd-badge">Dados ilustrativos</span>
      {children}
      {periods && <div className="wd-periods" role="radiogroup" aria-label="Período">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={period === p.id}
            aria-label={p.label}
            tabIndex={period === p.id ? 0 : -1}
            onClick={() => dispatch({ type: 'period', period: p.id })}
            onKeyDown={(e) => {
              const i = PERIODS.findIndex((x) => x.id === period);
              const delta =
                e.key === 'ArrowRight' || e.key === 'ArrowDown'
                  ? 1
                  : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
                    ? -1
                    : 0;
              if (!delta) return;
              e.preventDefault();
              const next = PERIODS[(i + delta + PERIODS.length) % PERIODS.length];
              dispatch({ type: 'period', period: next.id });
              (e.currentTarget.parentElement?.children[PERIODS.indexOf(next)] as HTMLElement)?.focus();
            }}
          >
            {p.id}
          </button>
        ))}
      </div>}
      {money && <button
        type="button"
        className="wd-ghost"
        aria-pressed={hidden}
        aria-label={hidden ? 'Mostrar valores' : 'Ocultar valores'}
        title={hidden ? 'Mostrar valores' : 'Ocultar valores'}
        onClick={() => dispatch({ type: 'toggleHidden' })}
      >
        <Icon name={hidden ? 'eyeOff' : 'eye'} />
      </button>}
    </div>
  );
}
