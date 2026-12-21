import type { ReactNode } from 'react';
import { Pulse, SvgSwap, delay, type VisualMeta } from './signals';

export const meta: VisualMeta = {
  name: 'Plataforma integrada',
  duration: 9,
  steps: [
    ['Evento', 0.5],
    ['Processamento', 1.8],
    ['Serviços', 3.5],
    ['Interfaces', 5.1],
  ],
};

type Point = readonly [number, number];
type Layout = {
  /** Prefixo dos ids e classe da variante. */
  key: 'wide' | 'land' | 'narrow';
  compact: boolean;
  width: number;
  height: number;
  /** Lado do plano, em unidades do mundo. */
  side: number;
  /** Projeção axonométrica: eixo x → (a, b), eixo y → (-a, b). */
  a: number;
  b: number;
  cx: number;
  cy: number;
  /** Altura de cada camada. */
  layer: number;
  /** Espaçamento horizontal entre serviços e entre módulos de infraestrutura, em pixels. */
  services: number;
  serviceSize: number;
  infra: number;
  infraSize: number;
  wealth: { x: number; y: number; w: number; h: number };
  phone: { x: number; y: number; w: number; h: number };
  chip: Point;
  font: number;
  /** Rótulos das camadas. */
  layerFont: number;
  /** Ampliação das telas do Django Wealth e do Django AI. */
  zoom: number;
};

const WIDE: Layout = {
  key: 'wide',
  compact: false,
  width: 720,
  height: 700,
  side: 330,
  a: 0.92,
  b: 0.28,
  cx: 372,
  cy: 474,
  layer: 166,
  services: 118,
  serviceSize: 23,
  infra: 188,
  infraSize: 31,
  wealth: { x: 18, y: 76, w: 282, h: 140 },
  phone: { x: 44, y: 254, w: 98, h: 168 },
  chip: [10, 650],
  font: 12.5,
  layerFont: 11,
  zoom: 1,
};

/** Variante horizontal, para palcos baixos e largos: mesma cena, camadas menos espaçadas. */
const LAND: Layout = {
  key: 'land',
  compact: false,
  width: 800,
  height: 560,
  side: 340,
  a: 0.92,
  b: 0.235,
  cx: 432,
  cy: 380,
  layer: 116,
  services: 120,
  serviceSize: 23,
  infra: 192,
  infraSize: 30,
  wealth: { x: 18, y: 70, w: 282, h: 140 },
  phone: { x: 40, y: 250, w: 98, h: 168 },
  chip: [12, 510],
  font: 14,
  layerFont: 12.5,
  zoom: 1.2,
};

const NARROW: Layout = {
  key: 'narrow',
  compact: true,
  width: 360,
  height: 584,
  side: 178,
  a: 0.92,
  b: 0.3,
  cx: 184,
  cy: 386,
  layer: 140,
  services: 64,
  serviceSize: 12,
  infra: 106,
  infraSize: 18,
  wealth: { x: 8, y: 40, w: 160, h: 98 },
  phone: { x: 40, y: 136, w: 62, h: 112 },
  chip: [6, 538],
  font: 10.5,
  layerFont: 9,
  zoom: 1,
};

const project = (l: Layout, x: number, y: number, z: number): Point => [
  l.cx + (x - y) * l.a,
  l.cy + (x + y) * l.b - z,
];
const pts = (...p: Point[]) => p.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ');
const at = ([x, y]: Point) => x.toFixed(1) + ' ' + y.toFixed(1);
/** Curva vertical suave entre dois pontos da tela. */
const riser = (p: Point, q: Point) => {
  const m = (p[1] + q[1]) / 2;
  return `M${at(p)}C${p[0].toFixed(1)} ${m.toFixed(1)} ${q[0].toFixed(1)} ${m.toFixed(1)} ${at(q)}`;
};

/** Posição de um módulo na linha central do plano, deslocado `offset` pixels na tela. */
function slot(l: Layout, offset: number) {
  const t = offset / (2 * l.a);
  return { x: l.side / 2 + t, y: l.side / 2 - t };
}

function Plane({ l, z, index }: { l: Layout; z: number; index: number }) {
  const s = l.side,
    depth = l.compact ? 5 : 7;
  const a = project(l, 0, 0, z),
    b = project(l, s, 0, z),
    c = project(l, s, s, z),
    d = project(l, 0, s, z);
  const down = (p: Point): Point => [p[0], p[1] + depth];
  const grid = [1, 2, 3, 4, 5]
    .map((k) => {
      const u = (k * s) / 6;
      return `M${at(project(l, u, 0, z))}L${at(project(l, u, s, z))}M${at(project(l, 0, u, z))}L${at(project(l, s, u, z))}`;
    })
    .join('');
  return (
    <g className="on" style={delay(index * 0.12)}>
      <polygon points={pts(d, c, down(c), down(d))} fill="#0c100e" stroke="#26302b" />
      <polygon points={pts(c, b, down(b), down(c))} fill="#070908" stroke="#26302b" />
      <polygon points={pts(a, b, c, d)} fill={`url(#sw-${l.key}-plane)`} stroke="#303b35" />
      <path d={grid} stroke="#dfffe0" strokeOpacity=".04" />
      <path d={`M${at(d)}L${at(c)}L${at(b)}`} stroke="#6b7a72" strokeOpacity=".55" fill="none" />
    </g>
  );
}

type BoxProps = {
  l: Layout;
  x: number;
  y: number;
  size: number;
  z: number;
  h: number;
  lit?: number;
  icon?: string;
  tone?: 'base' | 'dim';
};
/** Bloco extrudado; quando `lit` é definido, a face superior acende nesse instante. */
function Box({ l, x, y, size, z, h, lit, icon, tone = 'base' }: BoxProps) {
  const x0 = x - size,
    x1 = x + size,
    y0 = y - size,
    y1 = y + size,
    top = z + h;
  const p = (u: number, v: number, w: number) => project(l, u, v, w);
  const face = pts(p(x0, y0, top), p(x1, y0, top), p(x1, y1, top), p(x0, y1, top));
  const [mx, my] = p(x, y, top);
  const decal = `matrix(${((size * l.a) / 10).toFixed(3)} ${((size * l.b) / 10).toFixed(3)} ${(
    (-size * l.a) /
    10
  ).toFixed(3)} ${((size * l.b) / 10).toFixed(3)} ${mx.toFixed(1)} ${my.toFixed(1)})`;
  return (
    <g className={'box ' + tone}>
      <polygon className="side l" points={pts(p(x0, y1, z), p(x1, y1, z), p(x1, y1, top), p(x0, y1, top))} />
      <polygon className="side r" points={pts(p(x1, y0, z), p(x1, y1, z), p(x1, y1, top), p(x1, y0, top))} />
      <polygon className="top" points={face} />
      {lit !== undefined && <polygon className="top lit on" points={face} style={delay(lit)} />}
      {icon && (
        <g transform={decal}>
          <path className="glyph" d={icon} />
          {lit !== undefined && <path className="glyph lit on" d={icon} style={delay(lit + 0.1)} />}
        </g>
      )}
    </g>
  );
}

/** Rótulo alinhado à tela, com halo para manter o contraste sobre os planos. */
function Label({ p, lines, size }: { p: Point; lines: string[]; size: number }) {
  return (
    <text x={p[0]} y={p[1]} fontSize={size} textAnchor="middle" className="label">
      {lines.map((line, i) => (
        <tspan key={line} x={p[0]} dy={i ? size * 1.18 : 0}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

const ICONS = {
  ai: 'M-6 5L0-6 6 5ZM-6 5m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M6 5m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0M0-6m-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0',
  clients: 'M0-1.5a3.4 3.4 0 1 0 0-6.8a3.4 3.4 0 1 0 0 6.8M-6.5 7Q0-1 6.5 7',
  analytics: 'M-7 7V2M-2.5 7V-3M2 7V0M6.5 7V-7',
  portfolios: 'M0-7A7 7 0 1 0 7 0H0ZM2.5-8.5A6.5 6.5 0 0 1 8.5-2.5H2.5Z',
  reports: 'M-5.5-7.5H3L6-4.5V7.5H-5.5ZM-2.5-2H3M-2.5 1.5H3M-2.5 5H1',
};

/** Serviços na ordem espacial da camada intermediária; `null` indica serviço não afetado. */
const SERVICES = [
  { name: ['Inteligência', 'artificial'], short: ['IA'], icon: ICONS.ai, lit: 4.25 },
  { name: ['Gestão de', 'clientes'], short: ['Clientes'], icon: ICONS.clients, lit: null },
  { name: ['Analytics'], short: ['Analytics'], icon: ICONS.analytics, lit: 4.1 },
  { name: ['Carteiras'], short: ['Carteiras'], icon: ICONS.portfolios, lit: 4.4 },
  { name: ['Relatórios'], short: ['Relatórios'], icon: ICONS.reports, lit: null },
] as const;

const CHART = [44, 46, 45, 49, 47, 52, 50, 54, 53, 57, 55, 59, 58, 62, 60, 63, 61, 64];

function WealthScreen({ compact, variant }: { compact: boolean; variant: Layout['key'] }) {
  const w = compact ? 160 : 282,
    h = compact ? 98 : 140;
  const left = compact ? 9 : 14,
    right = w - left;
  const chartTop = compact ? 52 : 80,
    chartBottom = h - (compact ? 10 : 16);
  const xs = (i: number) => left + ((right - left) * i) / CHART.length;
  const ys = (v: number) => chartBottom - ((v - 42) / 24) * (chartBottom - chartTop);
  const line = CHART.map((v, i) => `${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join(' ');
  const last = CHART.length - 1;
  const next = `M${xs(last).toFixed(1)} ${ys(CHART[last]).toFixed(1)}L${xs(last + 1).toFixed(1)} ${ys(66).toFixed(1)}`;
  return (
    <>
      <rect width={w} height={h} rx={compact ? 6 : 9} className="screen" />
      <rect width={w} height={h} rx={compact ? 6 : 9} className="screenEdge lit on" style={delay(5.85)} />
      <g fill="#51d63b">
        {[0, 1, 2].map((i) => (
          <rect key={i} x={left + i * 4} y={(compact ? 14 : 20) - 4 - i * 2.5} width="2.4" height={5 + i * 2.5} rx=".6" />
        ))}
      </g>
      <text x={left + 16} y={compact ? 14 : 20} fontSize={compact ? 10.5 : 12.5} fontWeight="600" fill="#f1f5f2">
        Django Wealth
      </text>
      {!compact && (
        <g className="mono" fontSize="8.5" fill="#8f9b94">
          <circle cx={right - 44} cy={17} r="2.4" fill="#51d63b" className="blink" />
          <text x={right} y={20} textAnchor="end">
            AO VIVO
          </text>
        </g>
      )}
      <path d={`M${left} ${compact ? 21 : 30}H${right}`} stroke="#26302b" />
      <text x={left} y={compact ? 32 : 46} fontSize={compact ? 8 : 9.5} fill="#929e97">
        Patrimônio consolidado
      </text>
      <g fontSize={compact ? 13.5 : 19} fontWeight="600" fill="#f4f7f5" className="tight">
        <SvgSwap
          values={[
            [<text key="a" x={left} y={compact ? 46 : 68}>R$ 48,72 mi</text>, 0],
            [<text key="b" x={left} y={compact ? 46 : 68}>R$ 48,91 mi</text>, 5.9],
          ]}
        />
      </g>
      <g className="on" style={delay(6.05)}>
        <rect x={left + (compact ? 84 : 116)} y={compact ? 37 : 55} width={compact ? 38 : 46} height={compact ? 12 : 16} rx="3" fill="#163a20" />
        <text x={left + (compact ? 103 : 139)} y={compact ? 46 : 66.5} textAnchor="middle" fontSize={compact ? 8 : 9.5} fill="#8ff27c" className="mono">
          +0,39%
        </text>
      </g>
      {!compact &&
        [0, 1, 2].map((k) => (
          <path key={k} d={`M${left} ${chartTop + k * 18}H${right}`} stroke="#1f2723" strokeDasharray="2 3" />
        ))}
      <polygon
        points={`${left},${chartBottom} ${line} ${xs(last).toFixed(1)},${chartBottom}`}
        fill={`url(#sw-${variant}-area)`}
      />
      <polyline points={line} fill="none" stroke="#5ee04a" strokeWidth={compact ? 1.3 : 1.7} strokeLinejoin="round" />
      <path d={next} className="trace" pathLength={1} style={delay(5.9)} stroke="#a6ff93" strokeWidth={compact ? 1.4 : 1.8} fill="none" />
      <circle cx={xs(last + 1)} cy={ys(66)} r={compact ? 2.2 : 3} fill="#a6ff93" className="on" style={delay(6.4)} />
    </>
  );
}

function PhoneScreen({ compact }: { compact: boolean }) {
  const w = compact ? 62 : 98,
    h = compact ? 112 : 168,
    pad = compact ? 6 : 9;
  const rows = compact
    ? [['ITUB4', '38,67', '39,14']]
    : [
        ['ITUB4', '38,67', '39,14'],
        ['WEGE3', '48,75', null],
        ['PETR4', '37,62', null],
      ];
  return (
    <>
      <rect width={w} height={h} rx={compact ? 9 : 13} className="screen" />
      <rect width={w} height={h} rx={compact ? 9 : 13} className="screenEdge lit on" style={delay(6.1)} />
      <rect x={w / 2 - 9} y={5} width={18} height={3} rx={1.5} fill="#2a332e" />
      <text x={pad} y={compact ? 24 : 30} fontSize={compact ? 9 : 11.5} fontWeight="600" fill="#f1f5f2">
        Django AI
      </text>
      <path d={`M${pad} ${compact ? 30 : 38}H${w - pad}`} stroke="#26302b" />
      {rows.map(([ticker, before, after], i) => {
        const y = (compact ? 45 : 60) + i * 32;
        const size = compact ? 8.5 : 10;
        // Na versão compacta o valor desce para a linha seguinte, já que a tela tem 62 unidades.
        const vx = compact ? pad : w - pad,
          vy = compact ? y + 13 : y;
        return (
          <g key={ticker} className="mono" fontSize={size}>
            <text x={pad} y={y} fill="#d6ddd8">
              {ticker}
            </text>
            <g fill="#eef3ef" textAnchor={compact ? 'start' : 'end'} fontSize={compact ? 10 : size}>
              {after ? (
                <SvgSwap
                  values={[
                    [<text key="a" x={vx} y={vy}>{before}</text>, 0],
                    [<text key="b" x={vx} y={vy} fill="#9df58a">{after}</text>, 6.15],
                  ]}
                />
              ) : (
                <text x={vx} y={vy}>
                  {before}
                </text>
              )}
            </g>
            {after ? (
              <text x={pad} y={vy + (compact ? 12 : 13)} fontSize={compact ? 8.5 : size - 1.5} fill="#8ff27c" className="on" style={delay(6.3)}>
                ▲ 1,2%
              </text>
            ) : (
              <path d={`M${pad} ${y + 10}H${w - pad}`} stroke="#1d2521" />
            )}
          </g>
        );
      })}
      <g className="on" style={delay(6.6)}>
        <rect x={pad} y={h - (compact ? 30 : 34)} width={w - pad * 2} height={compact ? 20 : 22} rx="4" fill="#142a1b" stroke="#2f6b3a" />
        <text x={w / 2} y={h - (compact ? 17 : 19.5)} textAnchor="middle" fontSize={compact ? 8 : 8.5} fill="#a6f596">
          {compact ? 'Atualizado' : 'Análise atualizada'}
        </text>
      </g>
    </>
  );
}

/** Painel em pé sobre o plano superior, alinhado ao eixo x da projeção. */
function Standing({
  l,
  x,
  y,
  w,
  h,
  z,
  children,
}: {
  l: Layout;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  children: ReactNode;
}) {
  const base = project(l, x, y, z);
  const shadow = pts(project(l, x, y, z), project(l, x + w, y, z), project(l, x + w, y + 16, z), project(l, x, y + 16, z));
  return (
    <g>
      <polygon points={shadow} fill="#000" opacity=".45" filter={`url(#sw-${l.key}-soft)`} />
      <g
        transform={`matrix(${l.a.toFixed(4)} ${l.b.toFixed(4)} 0 1 ${base[0].toFixed(1)} ${(
          base[1] - h
        ).toFixed(1)})`}
      >
        {children}
      </g>
    </g>
  );
}

function Architecture({ l }: { l: Layout }) {
  const zInfra = 0,
    zServices = l.layer,
    zApps = l.layer * 2;
  const font = l.font;
  const id = (name: string) => `sw-${l.key}-${name}`;

  // Infraestrutura: Dados → Processamento → APIs.
  const infra = [-1, 0, 1].map((k) => slot(l, k * l.infra));
  const s = l.infraSize,
    hInfra = l.compact ? 13 : 20;
  const rowInfra = project(l, l.side / 2, l.side / 2, zInfra)[1];
  const leftFace = (m: { x: number; y: number }, z: number, h: number) => project(l, m.x, m.y + s, z + h / 2);
  const rightFace = (m: { x: number; y: number }, z: number, h: number) => project(l, m.x + s, m.y, z + h / 2);
  const topOf = (m: { x: number; y: number }, z: number, h: number) => project(l, m.x, m.y, z + h);

  // Serviços.
  const services = SERVICES.map((svc, i) => ({ ...svc, ...slot(l, (i - 2) * l.services) }));
  const ss = l.serviceSize,
    hService = l.compact ? 9 : 14;
  const rowServices = project(l, l.side / 2, l.side / 2, zServices)[1];

  const wealthBase = project(l, l.wealth.x + (l.wealth.w * l.zoom) / 2, l.wealth.y, zApps);
  const phoneBase = project(l, l.phone.x + (l.phone.w * l.zoom) / 2, l.phone.y, zApps);
  const [chipX, chipY] = l.chip;
  const chipW = l.compact ? 132 : 166,
    chipMid = chipX + chipW * 0.5 * l.zoom,
    chipH = l.compact ? 32 : 38;

  const dataEntry = leftFace(infra[0], zInfra, hInfra);
  const layerLabel = (z: number) => {
    const corner = project(l, 0, l.side, z);
    return [Math.max(4, corner[0] - (l.compact ? 14 : 44)), corner[1] - (l.compact ? 22 : 34)] as Point;
  };

  return (
    <svg
      className={'architecture ' + l.key}
      viewBox={`0 0 ${l.width} ${l.height}`}
      role="img"
      aria-label="Uma nova cotação chega à camada de dados, é processada, passa pelas APIs, ativa os serviços de inteligência artificial, analytics e carteiras e atualiza os indicadores do Django Wealth e do Django AI. Arquitetura conceitual."
    >
      <defs>
        <linearGradient id={id("plane")} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#1c2621" stopOpacity=".92" />
          <stop offset="1" stopColor="#0b0f0d" stopOpacity=".86" />
        </linearGradient>
        <linearGradient id={id("area")} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#51d63b" stopOpacity=".28" />
          <stop offset="1" stopColor="#51d63b" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id("glow")}>
          <stop stopColor="#51d63b" stopOpacity=".42" />
          <stop offset="1" stopColor="#51d63b" stopOpacity="0" />
        </radialGradient>
        <filter id={id("soft")} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>

      {/* 01 · Infraestrutura */}
      <Plane l={l} z={zInfra} index={0} />
      <Pulse
        d={`M${chipMid} ${chipY}V${(dataEntry[1] + 12).toFixed(1)}Q${chipMid} ${dataEntry[1].toFixed(1)} ${(chipMid + 12).toFixed(1)} ${dataEntry[1].toFixed(1)}H${dataEntry[0].toFixed(1)}`}
        start={0.75}
        duration={0.85}
      />
      <Pulse d={`M${at(rightFace(infra[0], zInfra, 4))}L${at(leftFace(infra[1], zInfra, 4))}`} start={1.85} duration={0.6} />
      <Pulse d={`M${at(rightFace(infra[1], zInfra, 4))}L${at(leftFace(infra[2], zInfra, 4))}`} start={2.95} duration={0.6} />
      {/* Dados: placas empilhadas */}
      {[0, 1, 2].map((k) => (
        <Box key={k} l={l} {...infra[0]} size={s} z={zInfra + k * (l.compact ? 5 : 8)} h={l.compact ? 3 : 5} lit={1.55 + k * 0.1} />
      ))}
      {/* Processamento: núcleo com células */}
      <Box l={l} {...infra[1]} size={s} z={zInfra} h={hInfra} />
      {[-1, 0, 1].flatMap((i) =>
        [-1, 0, 1].map((j) => {
          const c = s * 0.3,
            u = infra[1].x + i * s * 0.62,
            v = infra[1].y + j * s * 0.62,
            top = zInfra + hInfra;
          const cell = pts(
            project(l, u - c, v - c, top),
            project(l, u + c, v - c, top),
            project(l, u + c, v + c, top),
            project(l, u - c, v + c, top),
          );
          return (
            <g key={i + ',' + j}>
              <polygon points={cell} className="cell" />
              <polygon points={cell} className="cell lit on" style={delay(2.45 + ((i + 1) * 3 + j + 1) * 0.045)} />
            </g>
          );
        }),
      )}
      {/* APIs: portas de saída */}
      <Box l={l} {...infra[2]} size={s} z={zInfra} h={hInfra} lit={3.45} />
      {[-0.5, 0, 0.5].map((k) => {
        const u = infra[2].x + k * s * 1.2;
        return (
          <path
            key={k}
            d={`M${at(project(l, u, infra[2].y - s * 0.7, zInfra + hInfra))}L${at(project(l, u, infra[2].y + s * 0.7, zInfra + hInfra))}`}
            className="port"
          />
        );
      })}
      {['Dados', 'Processamento', 'APIs'].map((name, i) => {
        const [x] = project(l, infra[i].x, infra[i].y, 0);
        return <Label key={name} p={[x, rowInfra + s * l.b * 2 + font * 1.9]} lines={[name]} size={font} />;
      })}

      {/* Sinais da infraestrutura para os serviços relacionados */}
      {services.map((svc, i) =>
        svc.lit === null ? null : (
          <Pulse
            key={i}
            d={riser(topOf(infra[2], zInfra, hInfra), project(l, svc.x, svc.y, zServices))}
            start={3.55 + [0.1, 0, 0, 0.05, 0][i]}
            duration={0.7}
          />
        ),
      )}

      {/* 02 · Serviços */}
      <Plane l={l} z={zServices} index={1} />
      {services.map((svc) => (
        <g key={svc.name.join(' ')}>
          {svc.lit !== null && (
            <ellipse
              cx={project(l, svc.x, svc.y, zServices)[0]}
              cy={project(l, svc.x, svc.y, zServices)[1]}
              rx={ss * 3.4}
              ry={ss * 1.2}
              fill={`url(#sw-${l.key}-glow)`}
              className="on"
              style={delay(svc.lit)}
            />
          )}
          <Box
            l={l}
            x={svc.x}
            y={svc.y}
            size={ss}
            z={zServices}
            h={hService}
            icon={svc.icon}
            lit={svc.lit ?? undefined}
            tone={svc.lit === null ? 'dim' : 'base'}
          />
          <Label
            p={[project(l, svc.x, svc.y, 0)[0], rowServices + ss * l.b * 2 + font * 1.75]}
            lines={[...(l.compact ? svc.short : svc.name)]}
            size={font}
          />
        </g>
      ))}

      {/* Sinais dos serviços para as aplicações */}
      <Pulse d={riser(topOf(services[0], zServices, hService), phoneBase)} start={5.1} duration={0.75} />
      <Pulse d={riser(topOf(services[2], zServices, hService), phoneBase)} start={5.2} duration={0.75} />
      <Pulse d={riser(topOf(services[2], zServices, hService), wealthBase)} start={5.15} duration={0.7} />
      <Pulse d={riser(topOf(services[3], zServices, hService), wealthBase)} start={5.05} duration={0.7} />

      {/* 03 · Aplicações */}
      <Plane l={l} z={zApps} index={2} />
      <Standing l={l} x={l.wealth.x} y={l.wealth.y} w={l.wealth.w * l.zoom} h={l.wealth.h * l.zoom} z={zApps}>
        <g transform={`scale(${l.zoom})`}>
          <WealthScreen compact={l.compact} variant={l.key} />
        </g>
      </Standing>
      <Standing l={l} x={l.phone.x} y={l.phone.y} w={l.phone.w * l.zoom} h={l.phone.h * l.zoom} z={zApps}>
        <g transform={`scale(${l.zoom})`}>
          <PhoneScreen compact={l.compact} />
        </g>
      </Standing>

      {/* Camadas */}
      {[
        ['01', 'Infraestrutura', zInfra],
        ['02', 'Serviços', zServices],
        ['03', 'Aplicações', zApps],
      ].map(([n, name, z]) => {
        const [x, y] = layerLabel(z as number);
        return (
          <text key={n} x={x} y={y} className="layerName" fontSize={l.layerFont}>
            <tspan className="layerIndex">{n}</tspan> {String(name).toUpperCase()}
          </text>
        );
      })}

      {/* Evento de entrada */}
      {/* A escala fica num grupo externo: a animação .rise usa transform CSS no grupo interno. */}
      <g transform={l.zoom === 1 ? undefined : `translate(${chipX} ${chipY}) scale(${l.zoom}) translate(${-chipX} ${-chipY})`}>
      <g className="rise" style={delay(0.5)}>
        <rect x={chipX} y={chipY} width={chipW} height={chipH} rx="6" className="chip" />
        <circle cx={chipX + 11} cy={chipY + chipH / 2} r="3" fill="#51d63b" className="blink" />
        <text x={chipX + 21} y={chipY + (l.compact ? 13 : 15)} fontSize={l.compact ? 8 : 9} className="mono" fill="#8fa098">
          NOVA COTAÇÃO
        </text>
        <text x={chipX + 21} y={chipY + (l.compact ? 25.5 : 30)} fontSize={l.compact ? 10 : 12} className="mono" fill="#eef3ef">
          ITUB4 39,14 <tspan fill="#8ff27c">▲1,2%</tspan>
        </text>
      </g>
      </g>
    </svg>
  );
}

export default function SoftwareArchitectureVisual() {
  return (
    <div className="software">
      <Architecture l={WIDE} />
      <Architecture l={LAND} />
      <Architecture l={NARROW} />
    </div>
  );
}
