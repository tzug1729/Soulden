import { distanceMeters } from './steps';
import type { Recording } from './recording';
// One snapshot has one provenance. Missing measurements stay absent.
export type Origin = 'measured' | 'estimated';
export const originLabel = { measured: '実測', estimated: '推定' };
export interface Daily {
  date: Date;
  steps?: number;
}
export interface Activity {
  origin: Origin;
  connected: boolean;
  asOf: Date;
  days: readonly Daily[];
  recording?: Pick<
    Recording,
    | 'count'
    | 'trace'
    | 'invalid'
    | 'started'
    | 'threshold'
    | 'stepCm'
    | 'steps'
    | 'end'
    | 'unsaved'
  >;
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
export function historyCsv(a: Activity, stepCm: number) {
  const rows = recent(a, 28).filter((d) => d.steps !== undefined);
  return [
    '日付,推定歩数,種別,歩幅(cm),推定距離(m)',
    ...rows.map((d) =>
      [
        d.date.getFullYear() + '/' + shortDate(d.date),
        d.steps,
        originLabel[a.origin],
        stepCm,
        d.steps === undefined ? '' : distanceMeters(d.steps, stepCm),
      ].join(','),
    ),
  ].join('\r\n');
}
