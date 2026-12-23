import { offset, sum, type Activity, type ActivitySource } from './activity';
const intervals = [0.01, 0.05, 0.21, 0.19, 0.24, 0.14].map((energyMWh, i) => ({
  hour: i * 4,
  energyMWh,
}));
const energy = [
  0.42,
  0.5,
  0.4,
  0.61,
  0.6,
  0.5,
  0.7,
  0.52,
  0.7,
  0.58,
  0.62,
  0.6,
  0.64,
  0.62,
  0.45,
  0.55,
  0.53,
  0.51,
  0.7,
  0.55,
  0.6,
  0.46,
  0.58,
  0.67,
  0.71,
  0.83,
  0.92,
  sum(intervals.map((d) => d.energyMWh)),
];
const steps = [3620, 4584, 4720, 3910, 5290, 5250, 6842];
export function demoSnapshot(asOf: Date): Activity {
  return {
    asOf,
    origin: 'demo',
    connected: false,
    days: energy.map((energyMWh, i) => ({
      date: offset(asOf, i + 1 - energy.length),
      energyMWh,
      steps: steps[i + steps.length - energy.length],
    })),
    intervals,
    powerMW: [
      0.12, 0.35, 0.2, 0.3, 0.17, 0.54, 0.31, 0.4, 0.2, 0.48, 0.36, 0.28, 0.38, 0.24, 0.55,
      0.42,
    ],
    score: 86,
    previousScore: 82,
    leftPercent: 48,
    contactMs: 310,
    cadence: 112,
  };
}
export const demo: ActivitySource = {
  subscribe(receive) {
    let timer: number;
    function refresh() {
      const now = new Date();
      receive(demoSnapshot(now));
      timer = window.setTimeout(refresh, offset(now, 1).getTime() - now.getTime());
    }
    refresh();
    return () => clearTimeout(timer);
  },
};
