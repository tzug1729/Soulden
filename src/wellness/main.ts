import { Device, bluetooth } from '../device';
import { drawWave } from '../wave';
import { historyCsv, type ActivitySource } from './activity';
import { loadAccount, maxGoal, persist } from './account';
import {
  escapeText,
  navigation,
  pages,
  screen,
  status,
  historyRows,
  type Page,
  type View,
} from './views';
import { Walking } from './walking';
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

  busy: false,
};
let previousContent = '';
function render() {
  const state = status(view);
  if (badge.textContent !== state) badge.textContent = state;
  const content = screen(view);
  if (content !== previousContent) {
    main.innerHTML = content;
    draw();
    previousContent = content;
  }
  if (nav.querySelector<HTMLButtonElement>('[aria-current]')?.dataset.page !== view.page)
    nav.innerHTML = navigation(view.page);
}
let unsubscribe: (() => void) | undefined;
function use(source: ActivitySource) {
  unsubscribe?.();

  unsubscribe = source.subscribe((activity) => {
    view.activity = activity;
    view.recording = activity.recording;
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

function draw() {
  const r = view.recording;
  const canvas = main.querySelector('canvas');
  if (!r || !canvas) return;
  const p = r.trace.at(-1);
  drawWave(canvas, r.trace, null);
  document.querySelector('#high')!.textContent = String(p?.max ?? '—');
  document.querySelector('#low')!.textContent = String(p?.min ?? '—');
  document.querySelector('#amp')!.textContent = p ? String(p.max - p.min) : '—';
  document.querySelector('#counts')!.textContent =
    '通知 ' + r.count + ' 件 ・ 無効 ' + r.invalid + ' 件 ・ 推定 ' + r.steps + ' 歩';
}
window.setInterval(() => {
  if (view.page === 'bolt' && walking.connected) draw();
}, 100);
window.addEventListener('resize', draw);
function download(csv: string, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function history() {
  show(
    '歩行履歴（直近28日）',
    '<p>歩数・距離は推定です。現在の歩幅 ' +
      account.stepCm +
      ' cm で再計算しています。</p>' +
      historyRows(view, 28) +
      (view.activity.days.length
        ? '<button class="primary" data-action="save">日別CSVを保存</button>'
        : ''),
  );
}
function allowReplace() {
  return (
    !walking.recording?.unsaved || confirm('未保存の波形が失われます。破棄して続けますか？')
  );
}
async function connect() {
  if (view.busy) return;
  if (walking.connected) {
    walking.stop();
    view.page = 'bolt';
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (!bluetooth?.requestDevice)
    return show('Bluetooth を利用できません', 'HTTPS で Chrome または Edge をお試しください。');
  if (!allowReplace()) return;
  view.busy = true;
  render();
  try {
    await walking.start(account.threshold, account.stepCm);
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
  save: () => download(historyCsv(view.activity, account.stepCm), 'soulden-daily.csv'),
  raw: () => {
    const r = walking.recording;
    if (!r?.end || !r.count) return;
    download(r.csv(), 'soulden-pvdf-' + r.started.getTime() + '.csv');
    r.saved = true;
    render();
    show('波形CSV', 'ダウンロードを開始しました。ファイルの保存先をご確認ください。');
  },
  connect,
  lab: () => {
    if (view.busy) return show('機器に接続中です', '接続が完了してから開いてください。');
    if (walking.recording?.unsaved) {
      show(
        '波形を保存してください',
        '波形タブで記録を停止し、CSVを保存してから手押し計測ラボを開いてください。<button class="primary" data-action="review">波形を開く</button>',
      );
      return;
    }
    if (walking.connected && !confirm('歩数計測を停止して計測ラボへ移動しますか？')) return;
    walking.stop();
    location.href = './lab.html';
  },
  review: () => {
    modal.close();
    view.page = 'bolt';
    render();
    window.scrollTo(0, 0);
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

  if (d.action) actions[d.action]?.();
});
window.addEventListener('beforeunload', (e) => {
  if (walking.recording?.unsaved) {
    e.preventDefault();
    e.returnValue = '';
  }
});
window.addEventListener('pagehide', () => unsubscribe?.());
window.addEventListener('pageshow', (event) => {
  if (event.persisted) use(walking);
});
use(walking);
