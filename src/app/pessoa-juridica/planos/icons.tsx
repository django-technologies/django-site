import type { PlanId } from '@/lib/wealth-plans';

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

/** Ícones lineares dos planos: consolidação, análise e monitoramento. */
export function PlanIcon({ plan }: { plan: PlanId }) {
  return (
    <svg {...base}>
      {plan === 'essential' && <path d="m12 4 8 4-8 4-8-4 8-4ZM4 12l8 4 8-4M4 16l8 4 8-4" />}
      {plan === 'professional' && (
        <>
          <path d="M4 4v16h16" />
          <path d="m7.5 14.5 3.5-4 3 2.5 5-6" />
        </>
      )}
      {plan === 'intelligence' && (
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

export function CheckIcon({ label }: { label?: string }) {
  return (
    <svg {...base} strokeWidth={1.9} role={label ? 'img' : undefined} aria-hidden={label ? undefined : true} aria-label={label}>
      <path d="m5.5 12.5 4 4 9-9.5" />
    </svg>
  );
}

export function DashIcon({ label }: { label?: string }) {
  return (
    <svg {...base} role={label ? 'img' : undefined} aria-hidden={label ? undefined : true} aria-label={label}>
      <path d="M8 12h8" />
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
