const integer = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const twoDecimals = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export const HIDDEN = '••••••';

/** R$ 248.750.000 */
export const money = (value: number) => 'R$ ' + integer.format(Math.round(value));

/** R$ 248,8 mi */
export const millions = (value: number) => 'R$ ' + oneDecimal.format(value / 1e6) + ' mi';

/** Eixo: 240 mi */
export const axisMillions = (value: number) => integer.format(value / 1e6) + ' mi';

/** +10,15% (com sinal de menos tipográfico) */
export const signedPercent = (value: number) =>
  (value > 0 ? '+' : value < 0 ? '−' : '') + twoDecimals.format(Math.abs(value) * 100) + '%';

export const percent = (value: number) => integer.format(value) + '%';

const parts = (iso: string) => iso.slice(0, 10).split('-').map(Number);

/** 18/12/2026 */
export function longDate(iso: string) {
  const [y, m, d] = parts(iso);
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}
/** 18 dez 2026 */
export function readableDate(iso: string) {
  const [y, m, d] = parts(iso);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
/** dez/26 */
export function monthYear(iso: string) {
  const [y, m] = parts(iso);
  return `${MONTHS[m - 1]}/${String(y).slice(2)}`;
}
/** 18 dez */
export function dayMonth(iso: string) {
  const [, m, d] = parts(iso);
  return `${d} ${MONTHS[m - 1]}`;
}
/** 18/12 · 09:42 */
export function updateStamp(iso: string) {
  const [, m, d] = parts(iso);
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')} · ${iso.slice(11, 16)}`;
}

/** Participação: inteira quando exata (42%), senão com uma casa (41,6%). */
export const share = (value: number) =>
  (Math.abs(value - Math.round(value)) < 1e-9 ? integer.format(value) : oneDecimal.format(value)) + '%';

/** +R$ 1.234.567 / −R$ 12.000 */
export const signedMoney = (value: number) => (value < 0 ? '−' : '+') + money(Math.abs(value));

const quantityFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
/** 24.209 / 384,75 */
export const quantity = (value: number) => quantityFormat.format(value);

/** R$ 24,44 */
export const price = (value: number) => 'R$ ' + twoDecimals.format(value);

/** 15/05/2035 */
export const dateOnly = (iso: string) => longDate(iso);

/** R$ 248,75 mi / R$ 14,35 mi / R$ 850 mil / R$ 920 — forma curta para espaços estreitos. */
export function compactMoney(value: number) {
  const sign = value < 0 ? '−' : '';
  const v = Math.abs(value);
  if (v >= 1e9) return sign + 'R$ ' + twoDecimals.format(v / 1e9) + ' bi';
  if (v >= 1e6) return sign + 'R$ ' + twoDecimals.format(v / 1e6) + ' mi';
  if (v >= 1e4) return sign + 'R$ ' + integer.format(v / 1e3) + ' mil';
  return sign + money(v);
}
/** +R$ 1,2 mi */
export const signedCompact = (value: number) => (value < 0 ? '−' : '+') + compactMoney(Math.abs(value));

/** 10,15% (sem sinal) */
export const percent2 = (value: number) => (value < 0 ? '−' : '') + twoDecimals.format(Math.abs(value) * 100) + '%';
/** 8,3% */
export const percent1 = (value: number) => (value < 0 ? '−' : '') + oneDecimal.format(Math.abs(value) * 100) + '%';
/** +1,25 p.p. (recebe pontos percentuais) */
export const signedPp = (pp: number) =>
  (pp > 0.0049 ? '+' : pp < -0.0049 ? '−' : '') + twoDecimals.format(Math.abs(pp)) + ' p.p.';
/** 0,85 */
export const decimal2 = (value: number) => (value < 0 ? '−' : '') + twoDecimals.format(Math.abs(value));
/** 1.284 */
export const count = (value: number) => integer.format(value);
/** Quantidade com concordância: plural(1, 'caso', 'casos') → "1 caso"; plural(3, …) → "3 casos". */
export const plural = (value: number, one: string, many: string) => `${count(value)} ${value === 1 ? one : many}`;
/** Lista em português: ["a", "b", "c"] → "a, b e c". */
export const listPt = (items: readonly string[]) =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
/** R$ 1.234,56 */
export const cents = (value: number) => (value < 0 ? '−' : '') + 'R$ ' + twoDecimals.format(Math.abs(value));

const upToOne = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
/** Eixo percentual: 12% / 2,5% / −4% */
export const axisPercent = (value: number) => (value < -1e-12 ? '−' : '') + upToOne.format(Math.abs(value) * 100) + '%';
/** Eixo monetário curto: 1,2 mi / 850 mil */
export function axisMoney(value: number) {
  const v = Math.abs(value);
  const sign = value < -1e-9 ? '−' : '';
  if (v >= 1e6) return sign + upToOne.format(v / 1e6) + ' mi';
  if (v >= 1e3) return sign + integer.format(v / 1e3) + ' mil';
  return sign + integer.format(v);
}
