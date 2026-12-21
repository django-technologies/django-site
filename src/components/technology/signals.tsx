import type { CSSProperties, ReactNode } from 'react';

/** Atraso de animação CSS em segundos. Aceita vários valores para animações múltiplas. */
export const delay = (...seconds: number[]): CSSProperties => ({
  animationDelay: seconds.map((s) => s.toFixed(2) + 's').join(','),
});

export type Step = readonly [label: string, start: number];
export type VisualMeta = {
  /** Título exibido na barra do palco. */
  name: string;
  /** Duração total da sequência, em segundos. */
  duration: number;
  /** Etapas narrativas e o instante em que cada uma começa. */
  steps: readonly Step[];
};

/**
 * Conexão com sinal luminoso: trilho discreto, pulso que percorre o caminho
 * e trilho ativado que permanece visível depois da passagem do sinal.
 */
export function Pulse({
  d,
  start,
  duration = 0.8,
  keep = true,
}: {
  d: string;
  start: number;
  duration?: number;
  keep?: boolean;
}) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} className="wire" />
      {keep && <path d={d} className="wire lit on" style={delay(start + duration * 0.7)} />}
      <path
        d={d}
        className="pulse"
        pathLength={1}
        style={{ ...delay(start), animationDuration: duration + 's' }}
      />
    </g>
  );
}

/**
 * Troca de valores sem estado React: cada valor entra e sai por CSS.
 * Os valores ficam empilhados na mesma célula, preservando a largura máxima.
 */
export function Swap({ values }: { values: readonly (readonly [ReactNode, number])[] }) {
  return (
    <span className="swap">
      {values.map(([value, start], i) => {
        const next = values[i + 1]?.[1];
        const inner =
          next === undefined ? (
            <span>{value}</span>
          ) : (
            <span className="gone" style={delay(next)}>
              {value}
            </span>
          );
        return i === 0 ? (
          <span key={i}>{inner}</span>
        ) : (
          <span key={i} className="on" style={delay(start)}>
            {inner}
          </span>
        );
      })}
    </span>
  );
}

/** Mesma troca de valores para textos SVG. */
export function SvgSwap({ values }: { values: readonly (readonly [ReactNode, number])[] }) {
  return (
    <>
      {values.map(([value, start], i) => {
        const next = values[i + 1]?.[1];
        const inner = next === undefined ? value : <g className="gone" style={delay(next)}>{value}</g>;
        return i === 0 ? (
          <g key={i}>{inner}</g>
        ) : (
          <g key={i} className="on" style={delay(start)}>
            {inner}
          </g>
        );
      })}
    </>
  );
}
