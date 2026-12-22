import './samples';
import { Trial, type Sample } from './session';
import { Csv } from './csv';
import { Device, bluetooth } from './device';
import { drawWave } from './wave';
interface Elements {
  pair: HTMLDialogElement;
  reference: HTMLInputElement;
  sensor: HTMLInputElement;
  condition: HTMLSelectElement;
  setup: HTMLFormElement;
  action: HTMLButtonElement;
  choose: HTMLButtonElement;
}

function element<K extends string>(id: K) {
  const el = document.getElementById(id);
  if (!el) throw Error('Missing element: ' + id);
  return el as K extends keyof Elements ? Elements[K] : HTMLElement;
}
const nav = document.querySelector('nav')!;
const tabs = nav.querySelectorAll('button');
tabs.forEach((button, index) => {
  button.onclick = () => show(index);
});
for (let i = 0; i < 22; i++) {
  element('sole').innerHTML +=
    '<path transform="scale(' +
    (1 - i * 0.041) +
    ')" fill="none" stroke="url(#mint)" stroke-width="1.7" d="M-44 -20 C-76 -108 -26 -144 23 -119 C82 -92 48 -41 37 0 S58 109 12 122 S-46 81 -29 31 Q-21 10 -44 -20Z"/>';
}
const canvas = document.querySelector('canvas')!;
let closeDevice: (() => void) | null = null;
let trial: Trial | null = null;
let busy = false;
let points: Sample[] = [];
let frame = 0;
const active = () => trial && !trial.end;

function show(index: number) {
  document.querySelectorAll('section').forEach((el, i) => {
    el.hidden = i !== index;
    nav.children[i].classList.toggle('active', i === index);
  });
  document.querySelector('h1')!.textContent = tabs[index].textContent?.trim() ?? '';
  window.scrollTo(0, 0);
  draw();
}

function draw() {
  drawWave(canvas, points, trial?.base ?? null);
}
window.addEventListener('resize', draw);

function refresh() {
  frame = 0;
  const p = points[points.length - 1];
  element('max').textContent = p?.max?.toString() ?? '—';
  element('min').textContent = p?.min?.toString() ?? '—';
  element('base').textContent = trial?.base?.toFixed(1) ?? '—';
  const rows = trial?.rows;
  element('time').textContent = ((rows?.[rows.length - 1]?.[0] ?? 0) / 1000).toFixed(1) + ' 秒';
  const html = [
    ['押下回数', trial?.count, '回'],
    ['振幅', p ? p.max - p.min : null, 'ADC'],
    ['押下間隔', trial?.interval || null, 'ms'],
  ]
    .map(
      ([name, v, unit]) =>
        '<div>' + name + '<b>' + (v ?? '—') + '<small>' + unit + '</small></b></div>',
    )
    .join('');
  element('stats').innerHTML = element('summary').innerHTML = html;
  if (trial && !trial.end && rows)
    element('notice').textContent =
      trial.base === null
        ? '手を離してください　' + rows.length + ' / 40'
        : '記録中　' + rows.length + ' 件　｜　除外 ' + trial.invalid + ' 件';
  draw();
}

function sample(p: Sample | null) {
  if (!trial || trial.end) return;
  trial.add(p);
  if (p) {
    points.push(p);
    if (points.length > 200) points.shift();
  }
  if (!frame) frame = requestAnimationFrame(refresh);
}

function update(message: string) {
  const done = !!trial?.end;
  element('status').textContent = active()
    ? '記録中 · 波形へ'
    : busy
      ? '接続中'
      : closeDevice
        ? '接続済み'
        : '未接続';
  element('status').classList.toggle('live', !!closeDevice);
  element('go').textContent = trial
    ? '波形を見る　→'
    : closeDevice
      ? '計測へ　→'
      : '機器を接続　→';
  element('action').textContent = done
    ? 'CSVを保存'
    : active()
      ? '記録を停止'
      : busy
        ? '接続中…'
        : closeDevice
          ? '記録を開始'
          : '機器を接続';
  element('action').disabled = busy || (done && !trial!.rows.length);
  element('disconnect').hidden = !closeDevice;
  element('setup').hidden = !!trial;
  element('next').hidden = element('result').hidden = !done;
  element('notice').textContent = message;
  refresh();
}

function stop(reason: string) {
  if (!trial) return;
  if (active()) trial.end = reason;
  update(
    (reason === 'interrupted' ? '切断により中断' : '停止') +
      '　' +
      trial.rows.length +
      ' 件　除外 ' +
      trial.invalid +
      ' 件',
  );
}

function lost() {
  closeDevice = null;
  if (active()) stop('interrupted');
  else update('切断しました。' + (trial ? '記録は保持しています。' : '再接続できます。'));
}
const pair = element('pair');
let attempt = 0;

function connect() {
  if (closeDevice || trial) return show(1);
  const supported = !!bluetooth?.requestDevice;
  element('pairMessage').textContent = supported
    ? 'センサーの電源を入れ、次の画面で「Solden」を選択してください。'
    : 'この環境ではBluetoothに接続できません。HTTPSでPCのChrome・Edge、またはiPhoneのBluefyをお試しください。';
  element('choose').disabled = !supported;
  element('choose').textContent = '機器を選択';
  pair.querySelector('details')!.open = false;
  pair.showModal();
}

function dismiss() {
  attempt++;
  busy = false;
  pair.close();
  update('Solden に接続してください。');
}
element('dismiss').onclick = dismiss;
pair.oncancel = (e) => {
  e.preventDefault();
  dismiss();
};
element('choose').onclick = async () => {
  if (busy) return;
  const id = ++attempt;
  busy = true;
  element('choose').disabled = true;
  element('choose').textContent = '接続中…';
  element('pairMessage').textContent = '機器を選択して、接続が完了するまでお待ちください。';
  try {
    const close = await Device.open(sample, () => {
      if (id === attempt) lost();
    });
    if (id !== attempt) return close();
    closeDevice = close;
    busy = false;
    pair.close();
    show(1);
    update('接続しました。素子から手を離して記録を開始してください。');
    element('action').focus({ preventScroll: true });
  } catch (e) {
    if (id !== attempt) return;
    busy = false;
    element('pairMessage').textContent =
      e instanceof Error && e.name === 'NotFoundError'
        ? '機器が選択されませんでした。もう一度選択できます。'
        : '接続できませんでした。電源と他の端末との接続を確認してください。';
    element('choose').disabled = false;
    element('choose').textContent = 'もう一度選択';
  }
};
element('status').onclick = connect;
element('go').onclick = connect;
element('disconnect').onclick = () => {
  if (active() && !confirm('記録を中断して切断しますか？')) return;
  closeDevice?.();
  lost();
};
element('reference').oninput = () => {
  const input = element('reference');
  element('diff').textContent =
    input.value && input.validity.valid
      ? '検出 − 目視　' + (trial!.count - Number(input.value)) + ' 回'
      : '';
};
element('next').onclick = () => {
  if (
    trial?.rows.length &&
    !confirm('CSVの保存を確認してください。現在の記録を破棄して次へ進みますか？')
  )
    return;
  trial = null;
  points = [];
  element('reference').value = '';
  element('diff').textContent = '';
  update(closeDevice ? '素子から手を離してください。' : 'Solden に接続してください。');
};
element('setup').onsubmit = (e) => e.preventDefault();
element('action').onclick = async () => {
  if (trial?.end) {
    if (!element('reference').reportValidity()) return;
    try {
      await Csv.save(trial, element('reference').value);
      element('notice').textContent = '保存先を確認してください。再出力もできます。';
    } catch (e) {
      element('notice').textContent = '保存を中止しました。記録は保持しています。';
    }
    return;
  }
  if (active()) return stop('completed');
  if (!closeDevice) return connect();
  if (!element('setup').checkValidity()) {
    document.querySelector('details')!.open = true;
    return element('setup').reportValidity();
  }
  const config = Array.from(
    document.querySelectorAll<HTMLInputElement>('#settings input'),
    (el) => Number(el.value),
  );
  if (config[2] >= Math.min(...config.slice(0, 2)))
    return update('静止幅を押下・解放閾値より小さくしてください。');
  trial = new Trial(element('sensor').value, element('condition').value, config);
  points = [];
  update('');
};
window.addEventListener('beforeunload', (e) => {
  if (trial?.rows.length) {
    e.preventDefault();
    e.returnValue = '';
  }
});
show(0);
update('Solden に接続してください。');
