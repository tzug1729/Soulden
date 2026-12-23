import { Device, bluetooth } from '../device';
import { demo } from './demo';
import { Walking } from './walking';
import {
  historyCsv,
  originLabel,
  periods,
  recent,
  shortDate,
  type ActivitySource,
} from './activity';
import {
  balanceOf,
  catalog,
  initialPoints,
  loadAccount,
  maxGoal,
  persist,
  redeem,
} from './account';
import { escapeText, fmt, navigation, pages, screen, type Page, type View } from './views';
import { distanceMeters } from './steps';

const main = document.querySelector('main')!;
const nav = document.querySelector('nav')!;
const modal = document.querySelector('dialog')!;
const badge = document.querySelector('#source')!;
const account = loadAccount();
const walking = new Walking(Device.open, (message) => show('歩数計測', message));
const view: View = {
  account,
  activity: { origin: 'estimated', connected: false, days: [], asOf: new Date() },
  page: 'home',
  period: 'week',
  busy: false,
};
let previousContent = '';
function render() {
  const a = view.activity;
  const status = originLabel[a.origin] + (a.connected ? '・歩数計測中' : '');
  if (badge.textContent !== status) badge.textContent = status;
  const content = screen(view);
  if (content !== previousContent) {
    main.innerHTML = content;
    previousContent = content;
  }
  if (nav.querySelector<HTMLButtonElement>('[aria-current]')?.dataset.page !== view.page)
    nav.innerHTML = navigation(view.page);
}
let unsubscribe: (() => void) | undefined;
function use(source: ActivitySource) {
  unsubscribe?.();
  view.selected = undefined;
  unsubscribe = source.subscribe((activity) => {
    view.activity = activity;
    render();
  });
}
function show(title: string, body: string) {
  modal.innerHTML = `<h2 id="modalTitle">${escapeText(title)}</h2>${body}<button data-action="close">閉じる</button>`;
  if (!modal.open) modal.showModal();
}
function save() {
  modal.close();
  render();
  try {
    persist(account);
  } catch {
    show('一時保存のみ', '再読み込みすると変更が失われます。');
  }
}
function edit(profile: boolean) {
  show(
    profile ? '表示名' : '目標・歩幅・検出設定',
    `<form>${
      profile
        ? '<label>ニックネーム<input name="nickname" required maxlength="12" pattern=".*\\S.*"></label>'
        : `<label>1日の歩数目標（歩）<input name="goal" type="number" min="1" max="${maxGoal}" required value="${account.goal}"></label>
 <label>1歩の長さ（cm）<input name="step" type="number" min="1" max="300" required value="${account.stepCm}"></label>
 <label>歩数検出しきい値（ADC）<input name="threshold" type="number" min="1" max="4095" required value="${account.threshold}"></label>
 <p>歩幅は履歴の距離にも反映されます。しきい値は次回の接続から有効です。低くすると小さな振動も拾います。</p>`
    }
 <button class="primary">保存</button></form>`,
  );
  const form = modal.querySelector('form')!;
  if (profile) form.querySelector('input')!.value = account.name;
  form.onsubmit = (e) => {
    e.preventDefault();
    const fields = new FormData(form);
    if (profile) account.name = String(fields.get('nickname')).trim();
    else {
      account.goal = Number(fields.get('goal'));
      account.threshold = Number(fields.get('threshold'));
      account.stepCm = Number(fields.get('step'));
    }
    save();
  };
}
function download() {
  const a = document.createElement('a');
  const activity = view.activity;
  a.href = URL.createObjectURL(
    new Blob(['\uFEFF' + historyCsv(activity, account.stepCm)], {
      type: 'text/csv;charset=utf-8',
    }),
  );
  a.download = 'soulden-' + activity.origin + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function history() {
  const activity = view.activity;
  const rows = recent(activity)
    .reverse()
    .map(
      (d) =>
        `<div class="row">${shortDate(d.date)}<b>${d.steps === undefined ? '—' : fmt(d.steps) + ' 歩・' + fmt(distanceMeters(d.steps, account.stepCm)) + ' m'}</b>${d.energyMWh === undefined ? '' : d.energyMWh.toFixed(2) + ' mWh'}</div>`,
    );
  show(
    '過去7日間（' + originLabel[activity.origin] + '）',
    `<p>推定距離は1歩 ${account.stepCm} cm で計算</p>` +
      rows.join('') +
      '<button class="primary" data-action="save">CSV出力</button>',
  );
}
function exchange(id: string) {
  const item = catalog.find((item) => item.id === id);
  if (!item) return;
  show(
    item.title + 'と交換',
    `<p>デモ専用です。実際の商品やクーポンは発行されません。</p>交換後の残高　${fmt(balanceOf(account) - item.cost)} pt<button class="primary">${item.cost} pt で交換する</button>`,
  );
  modal.querySelector<HTMLButtonElement>('.primary')!.onclick = () => {
    if (redeem(account, id)) save();
  };
}
async function connect() {
  if (view.busy) return;
  if (walking.connected) return walking.stop();
  if (!bluetooth?.requestDevice)
    return show('Bluetooth を利用できません', 'HTTPS で Chrome または Edge をお試しください。');
  view.busy = true;
  render();
  try {
    await walking.start(account.threshold);
    if (view.activity.origin === 'demo') use(walking);
  } catch (e) {
    show(
      '歩数計測',
      e instanceof Error && e.name === 'NotFoundError'
        ? '機器が選択されませんでした。'
        : '接続できませんでした。機器の電源と接続状態を確認してください。',
    );
  } finally {
    view.busy = false;
    render();
  }
}
const actions: Record<string, () => void> = {
  close: () => modal.close(),
  user: () => edit(true),
  goal: () => edit(false),
  chart: history,
  save: download,
  switch: () => use(view.activity.origin === 'demo' ? walking : demo),
  connect,
  lab: () => {
    if (view.busy) return show('機器に接続中です', '接続が完了してから開いてください。');
    if (walking.connected && !confirm('歩数計測を停止して計測ラボへ移動しますか？')) return;
    walking.stop();
    location.href = './lab.html';
  },
  orders: () =>
    show(
      '交換履歴（デモ）',
      account.orders
        .slice()
        .reverse()
        .map((o) => `<div class="row">${escapeText(o.title)}<b>−${fmt(o.cost)} pt</b></div>`)
        .join('') +
        (account.orders.length
          ? '<button data-action="reset">デモ残高をリセット</button>'
          : '交換履歴はありません。'),
    ),
  reset: () =>
    show(
      '交換履歴を消去しますか？',
      `デモ残高を${fmt(initialPoints)} pt に戻します。<button class="primary" data-action="confirmReset">リセットする</button>`,
    ),
  confirmReset: () => {
    account.orders = [];
    save();
  },
};
document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const d = event.target.closest('button')?.dataset;
  if (!d) return;
  if (d.page && Object.hasOwn(pages, d.page)) {
    view.page = d.page as Page;
    render();
    window.scrollTo(0, 0);
  }
  if (d.period || d.bar !== undefined) {
    if (d.period && Object.hasOwn(periods, d.period)) {
      view.period = d.period as View['period'];
      view.selected = undefined;
    } else view.selected = Number(d.bar);
    render();
    main
      .querySelector<HTMLButtonElement>(
        d.period ? '[data-period][aria-pressed=true]' : '[data-bar][aria-pressed=true]',
      )
      ?.focus({ preventScroll: true });
  }
  if (d.item) exchange(d.item);
  if (d.action) actions[d.action]?.();
});
window.addEventListener('pagehide', () => unsubscribe?.());
window.addEventListener('pageshow', (event) => {
  if (event.persisted) use(view.activity.origin === 'demo' ? demo : walking);
});
use(walking.hasHistory ? walking : demo);
