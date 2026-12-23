import { icon } from './icons';
import { chart, wave } from './charts';
import { recent, sum, periods, type Activity, type Period } from './activity';
import { balanceOf, catalog, weeklyGoal, type Account } from './account';
import { distanceMeters } from './steps';

export const pages = {
  home: 'ホーム',
  walk: 'フォーム',
  bolt: '発電',
  gift: 'リワード',
  user: 'マイページ',
};
export type Page = keyof typeof pages;
export type View = {
  page: Page;
  period: Period;
  selected?: number;
  activity: Activity;
  account: Account;
  busy: boolean;
};
export const fmt = (n: number) => n.toLocaleString('ja-JP');
export const escapeText = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const label = (id: Parameters<typeof icon>[0], title: string) =>
  `<div class="label">${icon(id)}${title}</div>`;
const value = (n: number | string | undefined, unit: string) =>
  `<div class="value">${typeof n === 'number' ? fmt(n) : (n ?? '—')}<em>${unit}</em></div>`;
const progress = (percent: number, cls = '') =>
  `<div class="track ${cls}"><div style="width:${Math.min(100, Math.max(0, percent))}%"></div></div>`;
const status = (a: Activity) => (a.connected ? '計測中' : '未接続');
const today = (a: Activity) => recent(a, 1)[0];
const balance = (a: Activity) =>
  a.leftPercent === undefined
    ? ''
    : `<div class="card">${label('balance', '荷重バランス')}<div class="balance"><div><span>左足</span>${fmt(a.leftPercent)}%</div><div>${fmt(100 - a.leftPercent)}%<span>右足</span></div></div>${progress(a.leftPercent, 'split')}</div>`;
const hero = (a: Activity) =>
  label('bolt', '今日の発電量') + value(today(a).energyMWh?.toFixed(2), 'mWh');
function distance(steps: number | undefined, cm: number) {
  if (steps === undefined) return '—';
  const m = distanceMeters(steps, cm);
  return m >= 1000 ? (m / 1000).toFixed(2) + ' km' : fmt(m) + ' m';
}
function home({ activity: a, account }: View) {
  const { steps, energyMWh } = today(a);
  const delta =
    a.score !== undefined && a.previousScore !== undefined
      ? a.score - a.previousScore
      : undefined;
  let total = 0;
  const trend = [0, ...(a.intervals ?? []).map((d) => (total += d.energyMWh))];
  return `<div class="date hint">${label('date', a.asOf.toLocaleDateString('ja-JP', { dateStyle: 'full' }))}</div>
 <button class="hero" data-page="${energyMWh === undefined ? 'user' : 'bolt'}">${energyMWh === undefined ? label('shoe', '今日の歩数') + value(steps, '歩') + progress((100 * (steps ?? 0)) / account.goal) : hero(a) + wave(trend)}</button>
 <button class="card points" data-page="gift">${icon('coin', 'coin')}<div>保有ポイント（デモ）${value(balanceOf(account), 'pt')}</div>${icon('next')}</button>
 <div class="pair"><button class="card" data-action="goal">${label('shoe', energyMWh === undefined ? '歩数目標' : '歩数')}${value(energyMWh === undefined ? account.goal : steps, '歩')}<p class="hint">${energyMWh === undefined ? '目標を変更' : '目標 ' + fmt(account.goal) + ' 歩'}</p></button>
 <button class="card" data-page="walk">${label('walk', 'フォーム')}${value(a.score, '/ 100')}<p class="hint">${delta === undefined ? '未評価' : '前回より ' + (delta >= 0 ? '+' : '') + delta}</p></button></div>
 <button class="card" data-action="goal"><div class="row">${label('walk', '移動距離（推定）')}<b>${distance(steps, account.stepCm)}</b></div><p>1歩 ${account.stepCm} cm</p></button>
 ${balance(a)}<button class="card" data-page="user"><div class="row">${label('signal', 'インソール')}<small>${status(a)}</small></div></button>`;
}
function form({ activity: a }: View) {
  const pressure = a.pressure
    ? `<img class="pressure" src="${escapeText(a.pressure.url)}" alt="${escapeText(a.pressure.description)}">`
    : a.origin === 'demo'
      ? '<div class="map" role="img" aria-label="圧力分布の例。赤が強く青が弱い"></div>'
      : '<p>圧力分布は未計測です。</p>';
  return `<div class="gauge"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" stroke="#deefdb"/><circle cx="50" cy="50" r="46" stroke="#159750" pathLength="100" stroke-dasharray="${a.score ?? 0} 100"/></svg>フォームスコア<b>${a.score ?? '—'}</b>/ 100</div>
 <div class="card">足裏の圧力${pressure}</div>
 ${balance(a)}<div class="pair"><div class="card">${label('clock', '接地時間')}${value(a.contactMs, 'ms')}</div><div class="card">${label('shoe', 'ケイデンス')}${value(a.cadence, '歩/分')}</div></div>`;
}
function energy({ activity: a, period, selected }: View) {
  return `<div class="hero">${hero(a)}</div><div class="tabs">${Object.entries(periods)
    .map(
      ([id, title]) =>
        `<button data-period="${id}" aria-pressed="${id === period}">${title}</button>`,
    )
    .join('')}</div>
 ${chart(a, period, selected)}
 <div class="card power"><div class="row">${label('bolt', '瞬時電力')}${value(a.powerMW?.at(-1)?.toFixed(2), 'mW')}</div>${wave(a.powerMW ?? [], true)}</div>`;
}
function rewards({ activity: a, account }: View) {
  const points = balanceOf(account);
  const steps = sum(recent(a).map((d) => d.steps));
  const percent = (100 * (steps ?? 0)) / weeklyGoal;
  return `<div class="gold">${label('coin', '保有ポイント（デモ）')}${value(points, 'pt')}</div>
 ${catalog.map(({ title, cost, id }) => `<div class="card reward"><div class="photo ${id}"></div><div>${title}${value(cost, 'pt')}<button class="outline" data-item="${id}" ${cost > points ? 'disabled' : ''}>${cost > points ? '残高不足' : '交換'}</button></div></div>`).join('')}
 <div class="card challenge">${label('goal', '直近7日間の歩数チャレンジ')}${steps === undefined ? '<p>7日分の記録が揃うと表示されます。</p>' : progress(percent) + value(steps, '歩 / ' + fmt(weeklyGoal) + ' 歩（' + Math.floor(percent) + '%）')}</div>
 <button class="row" data-action="orders">交換履歴（${account.orders.length}）${icon('next')}</button>`;
}
function profile({ activity: a, account, busy }: View) {
  const menu = [
    ['goal', '目標・歩幅・検出設定'],
    ['chart', '計測履歴'],
    ['save', 'CSV出力'],
    ['lab', '計測ラボ（手押し）'],
  ] as const;
  return `<button class="profile" data-action="user">${icon('user', 'avatar')}<span id="nickname">${escapeText(account.name)}</span>${icon('next')}</button>
 <div class="card"><div class="row">${label('signal', 'スマートインソール')}<small>${status(a)}</small></div><div class="product" role="img" aria-label="スマートインソール"></div>
 <button class="primary" data-action="connect" ${busy ? 'disabled' : ''}>${busy ? '接続中…' : a.connected ? '歩数計測を停止' : '接続して歩数を計測'}</button>
 <p>歩数は波形からの推定です。画面を開いたままご利用ください。</p>
 ${a.connected || busy ? '' : `<button data-action="switch">${a.origin === 'demo' ? '自分の歩数を見る' : '仮データに戻る'}</button>`}</div>
 <div class="card menu">${menu.map(([id, title]) => `<button data-action="${id}">${label(id, title)}${icon('next')}</button>`).join('')}</div>`;
}
const views = { home, walk: form, bolt: energy, gift: rewards, user: profile };
export function screen(view: View) {
  return '<h1>' + pages[view.page] + '</h1>' + views[view.page](view);
}
export function navigation(page: Page) {
  return (Object.keys(pages) as Page[])
    .map(
      (id) =>
        `<button data-page="${id}" ${page === id ? 'aria-current="page"' : ''}>${icon(id)}${pages[id]}</button>`,
    )
    .join('');
}
