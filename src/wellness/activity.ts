import { distanceMeters } from './steps';
// One snapshot has one provenance. Missing measurements stay absent.
export type Origin = 'demo' | 'measured' | 'estimated';
export const originLabel = { demo: '仮データ', measured: '実測', estimated: '推定' };
export interface Daily {
  date: Date;
  steps?: number;
  energyMWh?: number;
}
export interface Activity {
  origin: Origin;
  connected: boolean;
  asOf: Date;
  days: readonly Daily[];
  // Energy per time interval, not cumulative readings.
  intervals?: readonly { hour: number; energyMWh: number }[];
  powerMW?: readonly number[];
  score?: number;
  previousScore?: number;
  leftPercent?: number;
  contactMs?: number;
  cadence?: number;
  pressure?: { url: string; description: string };
}
export interface ActivitySource {
  subscribe(receive: (snapshot: Activity) => void): () => void;
}
export function offset(date: Date, n: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}
export const shortDate = (date: Date) =>
  date.toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' });
export function recent(a: Activity, count = 7) {
  const byDay = new Map(a.days.map((d) => [offset(d.date, 0).getTime(), d]));
  return Array.from({ length: count }, (_, i): Daily => {
    const date = offset(a.asOf, i + 1 - count);
    return byDay.get(date.getTime()) ?? { date };
  });
}
export function sum(values: readonly (number | undefined)[]) {
  let total = 0;
  for (const n of values) {
    if (n === undefined || !Number.isFinite(n)) return undefined;
    total += n;
  }
  return values.length ? total : undefined;
}
export const periods = { day: '日', week: '週', month: '月' };
export type Period = keyof typeof periods;
export function series(a: Activity, period: Period) {
  if (period === 'day')
    return (a.intervals ?? []).map((d) => ({ label: d.hour + '時', amount: d.energyMWh }));
  if (period === 'week')
    return recent(a).map((d) => ({ label: shortDate(d.date), amount: d.energyMWh }));
  const days = recent(a, 28);
  return Array.from({ length: 4 }, (_, i) => {
    const week = days.slice(i * 7, i * 7 + 7);
    return { label: shortDate(week[0].date) + '〜', amount: sum(week.map((d) => d.energyMWh)) };
  });
}
export function historyCsv(a: Activity, stepCm: number) {
  const rows = recent(a).filter((d) => d.energyMWh !== undefined || d.steps !== undefined);
  return [
    '日付,発電量(mWh),歩数,種別,歩幅(cm),推定距離(m)',
    ...rows.map((d) =>
      [
        d.date.getFullYear() + '/' + shortDate(d.date),
        d.energyMWh?.toFixed(2),
        d.steps,
        originLabel[a.origin],
        stepCm,
        d.steps === undefined ? '' : distanceMeters(d.steps, stepCm),
      ].join(','),
    ),
  ].join('\r\n');
}
