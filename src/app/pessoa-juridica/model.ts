import { assets, months, sources } from './data';

export const money = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
export const number = (v: number, d = 2) => v.toFixed(d).replace('.', ',');
export const pct = (v: number, d = 2) => number(v, d) + '%';
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const mean = (a: number[]) => sum(a) / a.length;
const last = (a: number[]) => a[a.length - 1];
function covariance(x: number[], y: number[]) {
  const mx = mean(x),
    my = mean(y);
  return sum(x.map((v, i) => (v - mx) * (y[i] - my))) / (x.length - 1);
}

// Fixed seed, 21 observations per simulated month. No live market inputs.
function samples() {
  let seed = 47;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  }
  return Array.from({ length: 504 }, (_, i) => {
    const market = noise() * 0.019 + Math.sin(i / 18) * 0.002;
    const rates = noise() * 0.001;
    return [
      0.00042 + rates,
      0.00065 + market + noise() * 0.012,
      0.00038 + market * 0.27 + noise() * 0.006,
      -0.00045 + market * 0.25 + noise() * 0.016,
      0.00032 + rates * 0.05 + noise() * 0.00004,
      0.00041 + rates * 0.02,
      0.0004 + market,
    ];
  });
}
const daily = samples();

function compound(series: number[]) {
  const levels = [1];
  for (const r of series) levels.push(last(levels) * (1 + r));
  return levels.map((v) => (v - 1) * 100);
}

export function portfolio(period: number) {
  const rows = daily.slice(-21 * period);
  const series = assets.map((_, i) => rows.map((row) => row[i]));
  const contributions = assets.map(() => 0);
  let capital = 1;
  // Daily rebalancing. Each contribution is measured against starting capital.
  const returns = rows.map((row) => {
    const parts = assets.map((asset, i) => (row[i] * asset.weight) / 100);
    parts.forEach((part, i) => {
      contributions[i] += capital * part * 100;
    });
    const r = sum(parts);
    capital *= 1 + r;
    return r;
  });
  const cumulative = compound(returns);
  let peak = 100;
  const drawdown = cumulative.map((v) => {
    peak = Math.max(peak, 100 + v);
    return ((100 + v) / peak - 1) * 100;
  });
  const correlations = series.map((x) =>
    series.map((y) => covariance(x, y) / Math.sqrt(covariance(x, x) * covariance(y, y))),
  );
  const lines = [
    { name: 'Carteira', color: '#228730', values: cumulative },
    { name: 'CDI', color: '#b57c20', values: compound(rows.map((r) => r[5])) },
    { name: 'Ibovespa', color: '#567aab', values: compound(rows.map((r) => r[6])) },
  ];
  return {
    lines,
    returns,
    contributions,
    correlations,
    drawdown,
    total: last(cumulative),
    volatility: 100 * Math.sqrt(252 * covariance(returns, returns)),
  };
}

export function overview() {
  const { returns, total } = portfolio(12);
  const flows = [4, -2, 6, 1, -4, 5, 3, -2, 5, 2, -3, 4].map((x) => x * 1e6);
  const balances = [248750000];
  for (let i = returns.length - 1; i >= 0; i--) {
    const flow = (i + 1) % 21 === 0 ? flows[Math.floor(i / 21)] : 0;
    balances.unshift((balances[0] - flow) / (1 + returns[i]));
  }
  return {
    balances,
    total,
    deposits: sum(flows.filter((v) => v > 0)),
    withdrawals: -sum(flows.filter((v) => v < 0)),
    flows,
  };
}

export const positions = sources.filter((s, i) => sources.findIndex((t) => t[2] === s[2]) === i);
export const consolidated = sum(positions.map((s) => s[3]));

export function cash(index: number) {
  const m = months[index];
  const total = sum(m.incoming);
  const expenses = sum(m.outgoing.slice(0, 7));
  return { ...m, total, expenses, savings: total - m.incoming[3] - expenses };
}

export function cashBand(values: number[], index: number, side: number) {
  const total = sum(values);
  const height = (216 * values[index]) / total;
  const stacked = (216 * sum(values.slice(0, index))) / total;
  const center = side ? 25 + 50 * index : stacked + height / 2 + 14 + 63 * index;
  const outer = center - height / 2;
  const inner = 117 + stacked;
  // Use paired Bézier boundaries so vertical thickness stays proportional at every x.
  const path = side
    ? `M300 ${inner} C440 ${inner} 450 ${outer} 600 ${outer} v${height} C450 ${outer + height} 440 ${inner + height} 300 ${inner + height} Z`
    : `M0 ${outer} C150 ${outer} 160 ${inner} 300 ${inner} v${height} C160 ${inner + height} 150 ${outer + height} 0 ${outer + height} Z`;
  return { height, center, path };
}
