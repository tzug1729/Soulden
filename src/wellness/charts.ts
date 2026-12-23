import { series, type Activity, type Period } from './activity';
export function wave(samples: readonly number[], power = false) {
  if (samples.length < 2) return '';
  const max = Math.max(...samples, 0.001);
  const points = samples.map((v, i) => [
    (i * 308) / (samples.length - 1) + 1,
    56 - (v * 49) / max,
  ]);
  let path = 'M' + points[0].join(' ');
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i],
      [px, py] = points[i - 1];
    const mid = (px + x) / 2;
    path += ' C' + [mid, py, mid, y, x, y].join(' ');
  }
  const color = power ? '#69be37' : '#bcf76e';
  return `<svg class="wave" viewBox="0 0 310 62" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".43"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path fill="url(#fill)" d="${path} V62 H0Z"/><path stroke="${color}" stroke-width="2.4" d="${path}"/></svg>`;
}
export function chart(a: Activity, period: Period, index?: number) {
  const data = series(a, period);
  if (!data.some((d) => d.amount !== undefined))
    return '<p class="card">この期間の発電量は未計測です。</p>';
  const selected = index !== undefined && data[index] ? index : data.length - 1;
  const peak = Math.max(0.001, ...data.map((d) => d.amount ?? 0));
  const display = (n?: number) => (n === undefined ? '未計測' : n.toFixed(2) + ' mWh');
  return `<div class="card"><div class="row" aria-live="polite">${data[selected].label}<b>${display(data[selected].amount)}</b></div><div class="chart">${data.map(({ label, amount }, i) => `<button data-bar="${i}" aria-label="${label} ${display(amount)}" aria-pressed="${i === selected}"><i style="height:${((amount ?? 0) * 92) / peak}%"></i><span>${label}</span></button>`).join('')}</div></div>`;
}
