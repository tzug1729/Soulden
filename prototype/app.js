const paths = {
  home: 'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  walk: 'M15 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 13l2-4 5-2 4 5 4 1M12 7l-2 7 5 3 2 5M10 14l-2 5-4 3',
  bolt: 'M14 2 3 14h8l-1 8 11-13h-8Z',
  gift: 'M2 8h20v4H2ZM4 12v9h16v-9M12 8v13M12 8C1 8 5-3 12 8 19-3 23 8 12 8',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2Z',
  next: 'M9 5l7 7-7 7',
  coin: 'M22 7a7 4 0 1 1-14 0 7 4 0 1 1 14 0M8 7v4a7 4 0 0 0 14 0V7M7 10C-1 11 1 17 9 17h3M2 14v3c0 5 14 5 14 0v-2',
  shoe: 'M4 11C1 13 2 18 5 20s7-2 9-5 9-2 7-8S14 1 11 5 8 9 4 11ZM11 6l3 2M9 9l2 2',
  balance: 'M12 3v17M8 21h8M4 7l8-2 8 2M5 7l-4 9q4 5 8 0ZM19 7l-4 9q4 5 8 0Z',
  clock: 'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 1h4M12 9v4l3 2',
  signal:
    'M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0M8 8q-4 4 0 8M16 8q4 4 0 8M5 5q-7 7 0 14M19 5q7 7 0 14',
  goal: 'M21 10A9 9 0 1 1 14 3M16 11a4 4 0 1 1-3-3M12 12l9-9M17 3v4h4',
  save: 'M12 2v13M7 10l5 5 5-5M3 15v6h18v-6',
  chart: 'M3 3v18h18M8 16V9M13 16V5M18 16v-4',
  date: 'M3 5h18v16H3ZM7 3v4M17 3v4M3 10h18',
  lab: 'M9 3h6M10 3v7L3 21h18l-7-11V3M7 15h10',
};
const icon = (key, cls = '') =>
  `<svg aria-hidden="true" class="${cls}" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
const names = ['ホーム', 'フォーム', '発電', 'リワード', 'マイページ'];
const icons = ['home', 'walk', 'bolt', 'gift', 'user'];
const items = [
  ['カフェラテ', 500],
  ['スムージー', 600],
];
const key = 'soulden.prototype.v1';
let state = { goal: 10000, orders: [], name: 'ゲスト' };
try {
  Object.assign(state, JSON.parse(localStorage.getItem(key)));
} catch {}
const points = () => 1280 - state.orders.reduce((total, i) => total - items[i][1], 0);
const main = document.querySelector('main'),
  nav = document.querySelector('nav'),
  modal = document.querySelector('dialog');
let page = 0,
  period = 1,
  selected = 6;
const fmt = (n) => n.toLocaleString('ja-JP');
const label = (id, title) => `<div class="label">${icon(id)}${title}</div>`;
const value = (n, unit) => `<div class="value">${n}<em>${unit}</em></div>`;
const progress = (percent, cls = '') =>
  `<div class="track ${cls}"><div style="width:${Math.min(100, percent)}%"></div></div>`;
const balance = () =>
  `<div class="card">${label('balance', '荷重バランス')}<div class="balance"><div><span>左足</span>48%</div><div>52%<span>右足</span></div></div>${progress(48, 'split')}</div>`;
function wave(power = false, id = 'fill') {
  const line = power
    ? 'M0 48 Q15 15 30 32 C52 55 53 10 70 35 S95 2 110 7 S125 45 145 27 S165 60 187 32 S206 4 226 25 S245 15 264 34 S286 -13 310 16'
    : 'M0 54 C36 32 43 50 74 39 S110 33 135 30 S172 13 202 18 S245 16 264 10 Q282 4 306 4';
  const color = power ? '#69be37' : '#bcf76e';
  return `<svg class="wave" viewBox="0 0 310 62" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".43"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path fill="url(#${id})" d="${line}V62H0Z"/><path stroke="${color}" stroke-width="2.4" d="${line}"/>${power ? '' : '<circle cx="306" cy="4" r="4" fill="#bcf76e"/>'}</svg>`;
}
const hero = () => label('bolt', '今日の発電量') + value('0.84', 'mWh');
const date = new Date();
const today = date.toLocaleDateString('ja-JP', { dateStyle: 'full' });
function home() {
  return `<div class="date hint">${label('date', today)}</div>
 <button class="hero" data-page="2">${hero()}${wave()}</button>
 <button class="card points" data-page="3">${icon('coin', 'coin')}<div>保有ポイント${value(fmt(points()), 'pt')}</div>${icon('next')}</button>
 <div class="pair"><button class="card" data-action="goal">${label('shoe', '歩数')}${value('6,842', '歩')}<p class="hint">目標 ${fmt(state.goal)} 歩</p></button>
 <button class="card" data-page="1">${label('walk', 'フォーム')}${value(86, '/ 100')}<p class="hint">前回より +4</p></button></div>
 ${balance()}<button class="card" data-page="4"><div class="row">${label('signal', 'インソール')}<small>未接続</small></div></button>`;
}
function form() {
  return `<div class="gauge"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" stroke="#deefdb"/><circle cx="50" cy="50" r="46" stroke="#159750" pathLength="100" stroke-dasharray="86 100"/></svg>フォームスコア<b>86</b>/ 100</div>
 <div class="card"><div class="row">足裏の圧力<small>デモ</small></div><div class="map" role="img" aria-label="左右のかかとと前足部に圧力が集中する例。赤が強く青が弱い"></div></div>
 ${balance()}<div class="pair"><div class="card">${label('clock', '接地時間')}${value(310, 'ms')}</div><div class="card">${label('shoe', 'ケイデンス')}${value(112, '歩/分')}</div></div>`;
}
const days = [0.46, 0.58, 0.67, 0.71, 0.83, 0.92, 0.84];
const dates = days.map((_, i) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - 6 + i).toLocaleDateString(
    'ja-JP',
    { month: 'numeric', day: 'numeric' },
  ),
);
const ranges = [
  [
    ['0時', '4時', '8時', '12時', '16時', '20時'],
    [0.01, 0.05, 0.21, 0.19, 0.24, 0.14],
  ],
  [dates, days],
  [
    ['3週前', '2週前', '1週前', '直近7日'],
    [3.73, 4.28, 3.89, 5.01],
  ],
];
function energy() {
  const [labels, values] = ranges[period];
  return `<div class="hero">${hero()}</div><div class="tabs">${['日', '週', '月'].map((t, i) => `<button data-period="${i}" aria-pressed="${i === period}">${t}</button>`).join('')}</div>
 <div class="card"><div class="row" aria-live="polite">${labels[selected]}<b>${values[selected].toFixed(2)} mWh</b></div><div class="chart">${values.map((n, i) => `<button data-bar="${i}" aria-label="${labels[i]} ${n} mWh" aria-pressed="${i === selected}"><i style="height:${(n * 92) / Math.max(...values)}%"></i><span>${labels[i]}</span></button>`).join('')}</div></div>
 <div class="card power"><div class="row">${label('bolt', '瞬時電力')}${value('0.42', 'mW')}</div>${wave(true)}</div>`;
}
function rewards() {
  return `<div class="gold">${label('coin', '保有ポイント')}${value(fmt(points()), 'pt')}</div>
 ${items.map(([title, cost], i) => `<div class="card reward"><div class="photo ${i ? 'smoothie' : ''}"></div><div>${title}${value(cost, 'pt')}<button class="outline" data-item="${i}" ${cost > points() ? 'disabled' : ''}>${cost > points() ? '残高不足' : '交換'}</button></div></div>`).join('')}
 <div class="card challenge">${label('goal', '今週の歩数チャレンジ')}${progress(68.432)}${value('34,216', '歩 / 50,000 歩（68%）')}</div>
 <button class="row" data-action="orders">交換履歴（${state.orders.length}）${icon('next')}</button>`;
}
function profile() {
  return `<button class="profile" data-action="user">${icon('user', 'avatar')}<span id="nickname"></span>${icon('next')}</button>
 <div class="card"><div class="row">${label('signal', 'スマートインソール')}<small>未接続</small></div><div class="product" role="img" aria-label="スマートインソール"></div><button class="primary" data-action="lab">▶ デモ計測</button></div>
 <div class="card menu">${[
   ['goal', '目標設定'],
   ['chart', '計測履歴'],
   ['save', 'CSV出力'],
   ['lab', '計測ラボ'],
 ]
   .map(
     ([id, title]) => `<button data-action="${id}">${label(id, title)}${icon('next')}</button>`,
   )
   .join('')}</div>`;
}
function render() {
  main.innerHTML = `<h1>${names[page]}</h1>` + [home, form, energy, rewards, profile][page]();
  if (page === 4) document.querySelector('#nickname').textContent = state.name;
  nav.innerHTML = names
    .map(
      (name, i) =>
        `<button data-page="${i}" ${page === i ? 'aria-current="page"' : ''}>${icon(icons[i])}${name}</button>`,
    )
    .join('');
}
function show(title, body) {
  modal.innerHTML = `<h2 id="modalTitle">${title}</h2>${body}<button data-action="close">閉じる</button>`;
  if (!modal.open) modal.showModal();
}
function save() {
  modal.close();
  render();
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    show('一時保存のみ', '再読み込みすると変更が失われます。');
  }
}
function edit(goal) {
  show(
    goal ? '1日の歩数目標' : '表示名',
    `<form><label>${goal ? '歩数（1〜100,000歩）' : 'ニックネーム'}<input required ${goal ? 'type="number" min="1" max="100000"' : 'maxlength="12" pattern=".*\\S.*"'}></label><button class="primary">保存</button></form>`,
  );
  const input = modal.querySelector('input');
  input.value = goal ? state.goal : state.name;
  modal.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    if (goal) state.goal = input.valueAsNumber;
    else state.name = input.value.trim();
    save();
  };
}
function download() {
  const rows = [
    '日付,発電量(mWh),種別',
    ...days.map((v, i) => dates[i] + ',' + v + ',仮データ'),
  ];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }),
  );
  a.download = 'soulden-demo.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const actions = {
  close: () => modal.close(),
  user: () => edit(false),
  goal: () => edit(true),
  save: download,
  chart: () =>
    show(
      '過去7日間の発電量（仮データ）',
      days
        .map((n, i) => `<div class="row">${dates[i]}<b>${n} mWh</b></div>`)
        .reverse()
        .join('') + '<button class="primary" data-action="save">CSV出力</button>',
    ),
  orders: () =>
    show(
      '交換履歴（デモ）',
      state.orders
        .map((i) => `<div class="row">${items[i][0]}<b>−${items[i][1]} pt</b></div>`)
        .reverse()
        .join('') +
        (state.orders.length
          ? '<button data-action="reset">デモ残高をリセット</button>'
          : '交換履歴はありません。'),
    ),
  reset: () =>
    show(
      '交換履歴を消去しますか？',
      'デモ残高を1,280 pt に戻します。<button class="primary" data-action="confirmReset">リセットする</button>',
    ),
  confirmReset: () => {
    state.orders = [];
    save();
  },
  lab: () => {
    show(
      '計測ラボ',
      '<p>波形の再生デモです。実機には接続しません。</p>' +
        wave(true, 'labFill') +
        '<button class="primary" data-action="pause">一時停止</button>',
    );
    const line = modal.querySelector('.wave path:last-child');
    line.setAttribute('pathLength', 100);
    line.style.strokeDasharray = '100';
    const animation = line.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], {
      duration: 2600,
      iterations: Infinity,
    });
    const button = modal.querySelector('.primary');
    button.onclick = () => {
      if (animation.playState === 'running') {
        animation.pause();
        button.textContent = '再生';
      } else {
        animation.play();
        button.textContent = '一時停止';
      }
    };
    modal.onclose = () => animation.cancel();
  },
};
document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const d = button.dataset;
  if (d.page !== undefined) {
    page = Number(d.page);
    render();
    window.scrollTo(0, 0);
  }
  if (d.period !== undefined || d.bar !== undefined) {
    if (d.period !== undefined) {
      period = Number(d.period);
      selected = ranges[period][0].length - 1;
    } else selected = Number(d.bar);
    render();
    main
      .querySelector(
        d.bar !== undefined
          ? '[data-bar][aria-pressed=true]'
          : '[data-period][aria-pressed=true]',
      )
      .focus({ preventScroll: true });
  }
  if (d.item !== undefined) {
    const i = Number(d.item),
      [name, cost] = items[i];
    show(
      name + 'と交換',
      `<p>デモ専用です。実際の商品やクーポンは発行されません。</p>交換後の残高　${fmt(points() - cost)} pt<button class="primary">${cost} pt で交換する</button>`,
    );
    modal.querySelector('.primary').onclick = () => {
      if (points() < cost) return;
      state.orders.push(i);
      save();
    };
  }
  if (d.action) actions[d.action]?.();
});
render();
