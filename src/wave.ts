import type { Sample } from './session';
export function drawWave(canvas: HTMLCanvasElement, points: Sample[], base: number | null) {
  if (!canvas.clientWidth) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = devicePixelRatio;
  canvas.width = w * d;
  canvas.height = h * d;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(d, d);
  const y = (v: number) => 10 + ((4095 - v) * (h - 20)) / 4095;
  for (const v of [0, 1024, 2048, 3072, 4095]) {
    ctx.fillStyle = '#607970';
    ctx.fillText(String(v), 0, y(v) + 4);
    ctx.fillStyle = '#e4efea';
    ctx.fillRect(32, y(v), w - 32, 1);
  }
  if (!points.length) {
    ctx.fillStyle = '#49675e';
    ctx.font = '14px sans-serif';
    ctx.fillText('受信待ち', w / 2 - 18, h * 0.39);
  }
  for (const [key, color, dash] of [
    ['max', '#008457', []],
    ['min', '#305dba', [6, 3]],
    ['base', '#7f817d', [2, 4]],
  ] as [keyof Sample | 'base', string, number[]][]) {
    if (key === 'base' && base == null) continue;
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash(dash);
    points.forEach((p, i) =>
      ctx.lineTo(32 + (i * (w - 34)) / 199, y(key === 'base' ? base! : p[key])),
    );
    ctx.stroke();
  }
}
