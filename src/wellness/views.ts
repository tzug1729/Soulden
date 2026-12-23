import { icon } from './icons';
import { recent, shortDate, type Activity } from './activity';
import type { Account } from './account';

import { distanceMeters } from './steps';

export const pages = {
  home: 'ホーム',
  walk: '歩行',
  bolt: '波形',
  gift: 'リワード',
  user: 'マイページ',
};
export type Page = keyof typeof pages;
export type View = {
  page: Page;
  activity: Activity;
  account: Account;
  busy: boolean;
  recording?: Activity['recording'];
};
export const fmt = (n: number) => n.toLocaleString('ja-JP');
export const escapeText = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const label = (id: Parameters<typeof icon>[0], title: string) =>
  `<div class="label">${icon(id)}${title}</div>`;
const value = (n: number, unit: string) => `<div class="value">${fmt(n)}<em>${unit}</em></div>`;
const progress = (percent: number) =>
  `<div class="track"><div style="width:${Math.min(100, percent)}%"></div></div>`;
export function status(v: View) {
  if (v.busy) return '接続中…';
  if (!v.activity.connected) return '未接続';
  return v.recording?.trace.length ? '接続済み・記録中' : '接続済み・受信待ち';
}
const today = (v: View) => recent(v.activity, 1)[0].steps;
const control = (v: View) =>
  `<button class="primary" data-action="connect" ${v.busy ? 'disabled' : ''}>${v.busy ? '接続中…' : v.activity.connected ? '記録を停止して切断' : 'PVDFセンサーに接続'}</button>`;
const lab = `<button class="card" data-action="lab"><div class="row">${label('lab', '手押し計測ラボ')}${icon('next')}</div><p>素子ID・試行条件・押下回数・波形CSV</p></button>`;
const saveTrial = (v: View) =>
  v.recording?.count && !v.activity.connected
    ? `<button class="primary" data-action="raw">${icon('save')}波形CSVを保存</button>`
    : '';
const setup = `<button class="card" data-action="goal"><div class="row">${label('goal', '目標・歩幅・検出設定')}${icon('next')}</div></button>`;
function distance(steps: number, cm: number) {
  const m = distanceMeters(steps, cm);
  return m >= 1000 ? (m / 1000).toFixed(2) + ' km' : fmt(m) + ' m';
}
function summary(v: View) {
  const { account, activity } = v;
  const steps = today(v);
  if (steps === undefined)
    return `<div class="card stack">${label('walk', '今日の歩行記録')}<p>今日はまだ記録がありません。最初の有効な通知を受信すると、推定歩数と距離を表示します。</p></div>`;
  return `<button class="card stack" data-page="walk"><div class="row">${label('walk', '今日の推定歩数')}<small>${activity.connected ? '本日累計' : '保存済み'}</small></div>
 <div class="row"><b class="metric">${fmt(steps)} 歩</b><b class="metric">${distance(steps, account.stepCm)}</b></div>
 ${progress((steps * 100) / account.goal)}<p>目標 ${fmt(account.goal)} 歩 ・ 1歩 ${account.stepCm} cm で推定</p></button>`;
}
function home(v: View) {
  const a = v.activity;
  return `<div class="date hint">${label('date', a.asOf.toLocaleDateString('ja-JP', { dateStyle: 'full' }))}</div>
 <div class="hero">${label('signal', 'PVDF 1素子 ・ 歩行試験')}
 <h2>${a.connected ? status(v) : v.busy ? '機器を選択してください' : 'センサーは未接続です'}</h2>
 <p>${a.connected ? '画面を開いたまま計測してください。停止後に波形CSVを保存できます。' : 'Soulden に接続して波形と推定歩数を記録します。'}</p>${control(v)}</div>
 ${summary(v)}
 <button class="card" data-page="bolt"><div class="row">${label('bolt', v.recording?.count ? '波形・記録データ' : '波形を見る')}${icon('next')}</div>${v.recording?.unsaved ? '<p>未保存の記録があります。</p>' : ''}</button>
 ${lab}
 <button class="card points" data-page="gift">${icon('gift', 'coin')}<div>リワード<p>歩行記録で獲得したバッジ</p></div>${icon('next')}</button>`;
}
function walk(v: View) {
  return `${summary(v)}<div class="card stack">${label('chart', '直近7日間の記録')}
 ${historyRows(v, 7)}
 <button class="primary" data-action="chart">履歴と日別CSV</button></div>${setup}
 <p>1素子の信号から検出したピークを1歩として推定します。片足の装着位置や振動で誤差が生じます。左右差・足圧分布・フォームは評価できません。</p>`;
}
export function historyRows(v: View, count: number) {
  return (
    recent(v.activity, count)
      .reverse()
      .filter((d) => d.steps !== undefined)
      .map(
        (d) =>
          `<div class="row record"><span>${shortDate(d.date)}</span><b>${fmt(d.steps!)} 歩</b>${distance(d.steps!, v.account.stepCm)}</div>`,
      )
      .join('') || '<p>この期間の記録はありません。</p>'
  );
}
function waveform(v: View) {
  const r = v.recording;
  return `<div class="card stack"><div class="row">${label('bolt', 'PVDF 1素子')}<small>${v.activity.connected ? status(v) : r?.count ? '停止済み' : '未接続'}</small></div>
 ${
   r?.count
     ? `<p>${r.started.toLocaleString('ja-JP')} 開始 ・ ${r.end === 'disconnected' ? '通信中断' : r.end ? '記録終了' : '記録中'}</p>
 <canvas aria-label="直近のADC最大値（実線）と最小値（破線）"></canvas>
 <div class="stats"><p>最大 ADC<b id="high"></b></p><p>最小 ADC<b id="low"></b></p><p>振幅 ADC<b id="amp"></b></p></div>
 <p id="counts"></p><p>しきい値 ${r.threshold} ADC ・ 1歩 ${r.stepCm} cm</p>`
     : '<p>有効な通知を受信すると、ここに波形が表示されます。</p>'
 }
 <p>50 ms ごとの最大値（実線）と最小値（破線）を表示します。発電量は測定していません。</p>
 ${saveTrial(v)}${control(v)}</div>
 <div class="card stack">${label('save', '研究用データ')}<p>歩行試験は接続と同時に記録を開始します。波形は一時保存です。停止後、次の試験やページ移動の前にCSVを保存してください。</p></div>${lab}`;
}
function rewards(v: View) {
  const days = recent(v.activity, 28);
  const best = Math.max(0, ...days.map((d) => d.steps ?? 0));
  const badges = [1, 100, 1000, 5000];
  return `<div class="gold">${label('gift', '歩行バッジ')}<h2>${badges.filter((n) => n <= best).length} / ${badges.length} 獲得</h2><p>直近28日間の1日あたりの最多推定歩数で判定します。</p></div>
 <div class="card stack">${badges.map((n) => `<div class="row record ${best >= n ? 'earned' : ''}">${label('goal', fmt(n) + ' 歩')}<small>${best >= n ? '達成' : '未達成'}</small></div>${progress((best * 100) / n)}`).join('')}</div>
 <button class="card" data-action="chart"><div class="row">${label('chart', '歩行記録を確認')}${icon('next')}</div></button><p>この端末の記録を使用します。ポイント付与や特典交換は準備中です。</p>`;
}
function profile({ account }: View) {
  return `<button class="profile" data-action="user">${icon('user', 'avatar')}<span id="nickname"><p>この端末の表示名</p>${escapeText(account.name)}</span>${icon('next')}</button>
 <div class="card menu"><button type="button" disabled>${label('user', 'アカウント情報')}<small>準備中</small></button></div>
 <h2 class="group-title">歩行・計測設定</h2>
 <div class="card menu">
 <button data-action="goal">${label('goal', '1日の目標')}<span>${fmt(account.goal)} 歩 ${icon('next')}</span></button>
 <button data-action="goal">${label('walk', '歩幅')}<span>${account.stepCm} cm ${icon('next')}</span></button>
 <button data-action="goal">${label('signal', '検出しきい値')}<span>${account.threshold} ADC ${icon('next')}</span></button></div>
 <h2 class="group-title">データ管理</h2>
 <div class="card menu"><button data-action="chart">${label('chart', '歩行履歴・日別CSV')}${icon('next')}</button></div>
 <p>表示名・設定・歩行履歴は、このブラウザに保存されます。</p>`;
}
const views = { home, walk, bolt: waveform, gift: rewards, user: profile };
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
