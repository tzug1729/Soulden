function drawFootMap(id: string, heel: number, ball: number) {
  const foot = document.getElementById(id)!;
  const outline =
    'M68 45C90 76 54 81 68 116C84 157 47 175 30 147C19 126 35 109 17 73C1 42 41 34 68 45Z';
  foot.innerHTML = `
 <defs>
 <clipPath id="${id}-mask"><path d="${outline}"/></clipPath>
 <radialGradient id="${id}-heat"><stop stop-color="#e75f34"/><stop offset=".45" stop-color="#ffb84d"/><stop offset="1" stop-color="#ffde8d" stop-opacity="0"/></radialGradient>
 </defs>
 <path d="${outline}" fill="#c8e6dc"/>
 <g clip-path="url(#${id}-mask)" fill="url(#${id}-heat)">
 <circle cx="52" cy="60" r="33" opacity="${ball}"/>
 <circle cx="46" cy="136" r="27" opacity="${heel}"/>
 </g>
 <g fill="#b1d8cc">
 <ellipse cx="64" cy="23" rx="12" ry="16"/>
 <ellipse cx="42" cy="24" rx="7" ry="12"/>
 <ellipse cx="28" cy="30" rx="6" ry="10"/>
 <ellipse cx="17" cy="39" rx="5" ry="8"/>
 <ellipse cx="10" cy="50" rx="4" ry="6"/>
 </g>`;
}
drawFootMap('foot-left', 0.75, 0.87);
drawFootMap('foot-right', 1, 0.62);
function drawHistory(elId: string) {
  const el = document.getElementById(elId)!;
  const days = ['月', '火', '水', '木', '金', '土', '日'];
  const vals = [0.62, 0.71, 0.55, 0.8, 0.68, 0.4, 0.3];
  el.innerHTML = vals
    .map(function (v, i) {
      const h = Math.round(v * 80);
      return (
        '<div class="hbar-wrap"><div class="hbar" style="height:' +
        h +
        'px"><span>' +
        (v * 1.4).toFixed(2) +
        '</span></div><div class="hbar-day">' +
        days[i] +
        '</div></div>'
      );
    })
    .join('');
}
drawHistory('history-bars');
const coupons = [
  { shop: 'みんなのマート', title: 'お惣菜10%引きクーポン', cost: 800, icon: '🛒' },
  { shop: 'スマイルコンビニ', title: 'ドリンク1本無料', cost: 500, icon: '🥤' },
  { shop: 'カフェ・ノキ', title: 'コーヒー50円引き', cost: 300, icon: '☕' },
  { shop: 'みんなのマート', title: '冷凍食品まとめ買い割引', cost: 1200, icon: '🧊' },
];

let balance = 1240;
function render() {
  document.querySelector('#points')!.textContent = balance + ' pt';
  const list = document.querySelector('#offers')!;
  list.innerHTML = '';
  for (const c of coupons) {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<div><small>${c.shop}</small><strong>${c.title}</strong>${c.cost.toLocaleString()} pt</div><button>交換</button>`;
    const btn = row.querySelector('button')!;
    btn.disabled = balance < c.cost;
    if (btn.disabled) btn.textContent = '残高不足';
    btn.onclick = () => {
      if (balance < c.cost) return;
      balance -= c.cost;
      document.querySelector('#redeemed')!.textContent = c.title + 'を模擬交換しました';
      render();
    };
    list.append(row);
  }
}
render();
