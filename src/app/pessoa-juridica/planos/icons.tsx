import type { ModuleId } from '@/lib/wealth-pricing';

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

/** Ícones lineares dos módulos. */
export function ModuleIcon({ module }: { module: ModuleId }) {
  return (
    <svg {...base}>
      {module === 'consolidacao' && <path d="m12 4 8 4-8 4-8-4 8-4ZM4 12l8 4 8-4M4 16l8 4 8-4" />}
      {module === 'fluxo-de-caixa' && <path d="M4 8.5h15M15.5 5 19 8.5 15.5 12M20 15.5H5M8.5 12 5 15.5 8.5 19" />}
      {module === 'inteligencia' && (
        <>
          <path d="M4 4v16h16" />
          <path d="m7.5 14.5 3.5-4 3 2.5 5-6" />
        </>
      )}
      {module === 'contexto' && (
        <>
          <path d="M4 5.5h12.5V17a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5.5Z" />
          <path d="M16.5 9.5H20V17a2 2 0 0 1-2 2M7.5 9.5H13M7.5 12.5H13M7.5 15.5h3" />
        </>
      )}
      {module === 'monitor-ia' && (
        <>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="4" />
          <path d="M12 12 17.6 6.4" />
          <circle cx="12" cy="12" r="0.6" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg {...base} strokeWidth={2}>
      <path d="m5.5 12.5 4 4 9-9.5" />
    </svg>
  );
}

export function ChevronIcon() {
  return (
    <svg {...base} strokeWidth={1.7}>
      <path d="m8 10 4 4 4-4" />
    </svg>
  );
}

export function MinusIcon() {
  return (
    <svg {...base} strokeWidth={1.7}>
      <path d="M6 12h12" />
    </svg>
  );
}

export function PlusIcon() {
  return (
    <svg {...base} strokeWidth={1.7}>
      <path d="M6 12h12M12 6v12" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg {...base} strokeWidth={1.7}>
      <path d="m7 7 10 10M17 7 7 17" />
    </svg>
  );
}
