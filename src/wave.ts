import type { Sample } from './session';
export function drawWave(canvas: HTMLCanvasElement, points: Sample[], base: number | null) {
  if (!canvas.clientWidth || !points.length) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    d = devicePixelRatio;
  canvas.width = w * d;
  canvas.height = h * d;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(d, d);
  ctx.font = '12px Inter, sans-serif';
  const y = (v: number) => 10 + ((4095 - v) * (h - 20)) / 4095;
  for (const v of [0, 1024, 2048, 3072, 4095]) {
    ctx.fillStyle = '#717171';
    ctx.fillText(String(v), 0, y(v) + 4);
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(32, y(v), w - 32, 1);
  }

  for (const [key, color, dash] of [
    ['max', '#00875f', []],
    ['min', '#394450', [6, 3]],
    ['base', '#7f817d', [2, 4]],
  ] as [keyof Sample | 'base', string, number[]][]) {
    if (key === 'base' && base == null) continue;
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash(dash);
    points.forEach((p, i) =>
      ctx.lineTo(
        36 + ((200 - points.length + i) * (w - 38)) / 199,
        y(key === 'base' ? base! : p[key]),
      ),
    );
    ctx.stroke();
  }
}
