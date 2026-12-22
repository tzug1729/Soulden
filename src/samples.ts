function drawFootMap(id: string, heel: number, ball: number) {
  const foot = document.getElementById(id)!;
  const outline =
    'M68 45C90 76 54 81 68 116C84 157 47 175 30 147C19 126 35 109 17 73C1 42 41 34 68 45Z';
  foot.innerHTML = `
 <defs>
 <clipPath id="${id}-mask"><path d="${outline}"/></clipPath>
 <radialGradient id="${id}-heat"><stop stop-color="#e75f34"/><stop offset=".45" stop-color="#ffb84d"/><stop offset="1" stop-color="#ffde8d" stop-opacity="0"/></radialGradient>
 </defs>
 <path d="${outline}" fill="#74d3b3"/>
 <g clip-path="url(#${id}-mask)" fill="url(#${id}-heat)">
 <circle cx="52" cy="60" r="33" opacity="${ball}"/>
 <circle cx="46" cy="136" r="27" opacity="${heel}"/>
 </g>
 <g fill="#8aded0">
 <ellipse cx="64" cy="23" rx="12" ry="16"/>
 <ellipse cx="42" cy="24" rx="7" ry="12"/>
 <ellipse cx="28" cy="30" rx="6" ry="10"/>
 <ellipse cx="17" cy="39" rx="5" ry="8"/>
 <ellipse cx="10" cy="50" rx="4" ry="6"/>
 </g>`;
}
drawFootMap('foot-left', 0.75, 0.87);
drawFootMap('foot-right', 1, 0.62);

const byId = (id: string) => document.getElementById(id)!;
const format = (value: number) => value.toLocaleString('ja-JP');

// 一般利用版のサンプル。実測値には使用しない。
const week = [
  { day: '月', steps: 2170, wh: 0.87 },
  { day: '火', steps: 2480, wh: 0.99 },
  { day: '水', steps: 1950, wh: 0.77 },
  { day: '木', steps: 2770, wh: 1.12 },
  { day: '金', steps: 2370, wh: 0.95 },
  { day: '土', steps: 1410, wh: 0.56 },
  { day: '日', steps: 1060, wh: 0.42 },
];
function renderWeek() {
  const peak = week.reduce((a, b) => (a.wh > b.wh ? a : b));
  byId('energy').textContent = week.reduce((sum, item) => sum + item.wh, 0).toFixed(2);
  byId('peak').textContent = '濃い緑は今週の最大値（' + peak.day + '曜日）';
  const chart = byId('history-bars');
  for (const entry of week) {
    const button = document.createElement('button');
    button.className = 'hbar-wrap';
    button.classList.toggle('peak', entry === peak);
    button.setAttribute('aria-label', entry.day + '曜日 ' + entry.wh + ' Wh');
    button.innerHTML = `<span class="hbar" style="height:${(entry.wh / peak.wh) * 90}px"><span>${entry.wh.toFixed(2)}</span></span>${entry.day}`;
    button.onclick = () => {
      chart
        .querySelectorAll('button')
        .forEach((el) => el.setAttribute('aria-pressed', String(el === button)));
      byId('dayData').textContent =
        entry.day + '曜日　' + format(entry.steps) + ' 歩　' + entry.wh.toFixed(2) + ' Wh';
    };
    chart.append(button);
    if (entry === peak) button.click();
    else button.setAttribute('aria-pressed', 'false');
  }
}
renderWeek();
const coupons = [
  { shop: 'みんなのマート', title: 'お惣菜10%引きクーポン', cost: 800 },
  { shop: 'スマイルコンビニ', title: 'ドリンク1本無料', cost: 500 },
  { shop: 'カフェ・ノキ', title: 'コーヒー50円引き', cost: 300 },
  { shop: 'みんなのマート', title: '冷凍食品まとめ買い割引', cost: 1200 },
];

type Coupon = (typeof coupons)[number];
const exchange = byId('exchange') as HTMLDialogElement;
const owned = new Map<Coupon, number>();
let balance = 1240;

function confirmExchange(coupon: Coupon) {
  byId('benefit').textContent = coupon.shop + '　' + coupon.title;
  byId('after').textContent =
    format(coupon.cost) +
    ' pt を使用　残高 ' +
    format(balance) +
    ' → ' +
    format(balance - coupon.cost) +
    ' pt';
  exchange.returnValue = '';
  exchange.onclose = () => {
    if (exchange.returnValue !== 'confirm' || balance < coupon.cost) return;
    balance -= coupon.cost;
    owned.set(coupon, (owned.get(coupon) ?? 0) + 1);
    render();
    const feedback = byId('redeemed');
    feedback.textContent = coupon.title + 'を保有クーポンに追加しました。';
    feedback.tabIndex = -1;
    feedback.focus();
  };
  exchange.showModal();
}
function render() {
  byId('points').textContent = format(balance);
  byId('wallet').hidden = !owned.size;
  byId('owned').replaceChildren();
  for (const [coupon, count] of owned) {
    const item = document.createElement('div');
    item.className = 'row';
    item.innerHTML = `<div><small>${coupon.shop}</small><strong>${coupon.title}</strong></div><span>${count} 枚</span>`;
    byId('owned').append(item);
  }
  const list = byId('offers');
  list.replaceChildren();
  for (const coupon of coupons) {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<div><small>${coupon.shop}</small><strong>${coupon.title}</strong>${format(coupon.cost)} pt</div><button>交換</button>`;
    const button = row.querySelector('button')!;
    button.disabled = balance < coupon.cost;
    if (button.disabled) button.textContent = '残高不足';
    button.onclick = () => confirmExchange(coupon);
    list.append(row);
  }
}
render();
