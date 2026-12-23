// Elementos gráficos próprios da página Sobre (SVG): ícones dos princípios e curvas topográficas.
// Os traços usam pathLength="1" para que a revelação seja feita só com stroke-dashoffset em CSS.

const r = (n: number) => Math.round(n * 100) / 100;

/** Espiral de Arquimedes: r = a + bθ. */
function spiralPath(cx: number, cy: number, turns: number, a: number, b: number): string {
  const points: string[] = [];
  const steps = Math.round(turns * 48);
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * turns * 2 * Math.PI;
    const radius = a + b * t;
    points.push(`${r(cx + radius * Math.cos(t))} ${r(cy + radius * Math.sin(t))}`);
  }
  return `M${points.join('L')}`;
}

// Raio final ≈ 27: cabe na mesma caixa dos demais ícones.
const SPIRAL = spiralPath(32, 32, 2.75, 0.8, 1.52);

type IconProps = { className?: string };

export function ScatterIcon({ className }: IconProps) {
  const dots: [number, number][] = [
    [16, 46],
    [23, 40],
    [30, 36],
    [37, 28],
    [44, 24],
    [52, 14],
  ];
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M6 6V58H60" pathLength={1} data-stroke />
      {dots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3} data-dot style={{ '--i': i } as React.CSSProperties} />
      ))}
    </svg>
  );
}

export function PrismIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M32 5L58 50L32 59L6 50Z" pathLength={1} data-stroke />
      <path d="M32 5L32 59M6 50L32 41L58 50" pathLength={1} data-stroke style={{ '--i': 1 } as React.CSSProperties} />
      <path d="M32 5L32 41" pathLength={1} data-stroke style={{ '--i': 2 } as React.CSSProperties} />
    </svg>
  );
}

export function BookIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M32 15C25 10 15 9 5 11V52C15 50 25 51 32 56" pathLength={1} data-stroke />
      <path d="M32 15C39 10 49 9 59 11V52C49 50 39 51 32 56" pathLength={1} data-stroke style={{ '--i': 1 } as React.CSSProperties} />
      <path d="M32 15V56" pathLength={1} data-stroke style={{ '--i': 2 } as React.CSSProperties} />
    </svg>
  );
}

export function SpiralIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d={SPIRAL} pathLength={1} data-stroke />
    </svg>
  );
}

export function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18">
      <path
        fill="currentColor"
        d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2Z"
      />
    </svg>
  );
}

export function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="26" height="26">
      <rect width="24" height="24" rx="3" fill="currentColor" />
      <path
        fill="#fff"
        d="M7.1 9.6h2.6V18H7.1V9.6Zm1.3-4.2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm2.9 4.2h2.5v1.15h.04c.35-.66 1.2-1.36 2.47-1.36 2.64 0 3.13 1.74 3.13 4V18h-2.6v-4.06c0-.97-.02-2.22-1.35-2.22-1.36 0-1.57 1.06-1.57 2.15V18h-2.6V9.6Z"
      />
    </svg>
  );
}

/**
 * Curvas de nível: famílias de linhas orgânicas, em continuidade com o relevo da serra.
 * Geradas deterministicamente (mesmo resultado no servidor e no cliente).
 */
function contour(i: number, width: number, height: number, lines: number): string {
  const offset = (i / (lines - 1)) * height * 1.15 - height * 0.08;
  const points: string[] = [];
  for (let x = -20; x <= width + 20; x += 12) {
    const u = x / width;
    const y =
      offset +
      42 * Math.sin(u * 5.2 + i * 0.32) +
      26 * Math.sin(u * 11.5 - i * 0.21 + 1.3) +
      70 * Math.sin(u * 2.1 + 0.6) * (0.4 + i / lines);
    points.push(`${r(x)} ${r(y)}`);
  }
  return `M${points.join('L')}`;
}

export function Topography({ className, lines = 30 }: IconProps & { lines?: number }) {
  const width = 900;
  const height = 620;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <g fill="none" strokeWidth={1.1}>
        {Array.from({ length: lines }, (_, i) => (
          <path
            key={i}
            d={contour(i, width, height, lines)}
            stroke={i % 3 === 0 ? '#51d63b' : '#3aa82c'}
            strokeOpacity={i % 3 === 0 ? 0.75 : 0.3 + ((i * 7) % 5) * 0.08}
          />
        ))}
      </g>
    </svg>
  );
}
