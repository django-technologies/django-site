import type { ReactNode } from 'react';
import { FitValue } from './fit-value';
import { Icon, type IconName } from './icons';

export function MetricCard({
  label,
  value,
  icon,
  tone,
  detail,
  hint,
  compact,
}: {
  label: string;
  value: ReactNode;
  /** Forma abreviada do valor, usada só quando o completo não cabe no cartão. */
  compact?: string;
  icon: IconName;
  tone?: 'up' | 'down';
  detail?: ReactNode;
  /** Explicação curta, exibida como dica (title) e lida por leitores de tela. */
  hint?: string;
}) {
  return (
    <div className="wd-card wd-metric">
      <div className="wd-metric-label">
        <span>{label}</span>
        <span className="wd-metric-icon" title={hint}>
          <Icon name={icon} />
          {hint && <span className="wd-sr">{hint}</span>}
        </span>
      </div>
      <strong data-tone={tone}>
        {compact && typeof value === 'string' ? <FitValue full={value} compact={compact} /> : value}
      </strong>
      {detail && <small>{detail}</small>}
    </div>
  );
}
