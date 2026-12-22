const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const mean = (a: number[]) => sum(a) / a.length;
function deviation(a: number[]) {
  const m = mean(a);
  return Math.sqrt(sum(a.map((x) => (x - m) ** 2)) / (a.length - 1));
}
function correlate(a: number[], b: number[]) {
  const x = mean(a),
    y = mean(b);
  return sum(a.map((v, i) => (v - x) * (b[i] - y))) / ((a.length - 1) * deviation(a) * deviation(b));
}
function levels(returns: number[]) {
  let price = 100;
  return [price, ...returns.map((r) => (price *= 1 + r))];
}

/** Maior queda entre um pico e o vale seguinte, com os pregões de início e fim. */
export function deepestDrawdown(price: readonly number[]) {
  let peak = 0,
    best = { peak: 0, trough: 0, depth: 0 };
  price.forEach((v, i) => {
    if (v > price[peak]) peak = i;
    const depth = v / price[peak] - 1;
    if (depth < best.depth) best = { peak, trough: i, depth };
  });
  return best;
}

export const classes = ['Ações', 'Juros', 'Dólar', 'Fundos', 'Ouro'];
export function simulate() {
  let seed = 137;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  const shock = () => noise() + noise() + noise();
  const samples = Array.from({ length: 252 }, (_, i) => {
    const equity = shock() * 0.011 + 0.0005 + Math.cos(i / 16) * 0.0016;
    const rates = shock() * 0.004 - 0.12 * equity;
    const fx = shock() * 0.008 - 0.39 * equity;
    return [
      equity,
      rates,
      fx,
      0.36 * equity + 0.3 * rates + shock() * 0.004,
      0.33 * fx + shock() * 0.008,
    ];
  });
  const series = classes.map((_, i) => samples.map((row) => row[i]));
  const returns = series[0];
  const benchmark = samples.map(
    ([stock, rates, fx, fund, gold]) => stock * 0.35 + rates * 0.25 + fx * 0.1 + fund * 0.2 + gold * 0.1,
  );
  const price = levels(returns),
    reference = levels(benchmark);
  const matrix = series.map((a, i) => series.map((b, j) => (i === j ? 1 : correlate(a, b))));
  const bands = price.slice(19).map((_, i) => {
    const window = price.slice(i, i + 20),
      center = mean(window),
      width = 2 * deviation(window);
    return { center, upper: center + width, lower: center - width };
  });
  let peak = 100;
  const drawdown = Math.min(
    ...price.map((v) => {
      peak = Math.max(peak, v);
      return v / peak - 1;
    }),
  );
  const mu = mean(returns),
    sd = deviation(returns);
  const radius = Math.ceil(Math.max(...returns.map(Math.abs)) * 100) / 100;
  const count = 19,
    step = (radius * 2) / count;
  const bins = Array.from({ length: count }, (_, i) => {
    const start = -radius + i * step;
    return { start, end: start + step, count: 0, tail: Math.abs(start + step / 2 - mu) >= 2 * sd };
  });
  for (const r of returns) bins[Math.min(count - 1, Math.floor((r + radius) / step))].count++;
  const normal = Array.from({ length: 101 }, (_, i) => {
    const z = (radius * (i / 50 - 1) - mu) / sd;
    return (Math.exp((-z * z) / 2) * returns.length * step) / (sd * Math.sqrt(2 * Math.PI));
  });
  return {
    price,
    reference,
    returns,
    benchmark,
    bands,
    matrix,
    bins,
    normal,
    drawdown,
    volatility: sd * Math.sqrt(252),
    correlation: correlate(returns, benchmark),
  };
}

export const research = simulate();
export const decimal = (x: number, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
export const percent = (x: number) => decimal(x * 100, 1) + '%';
