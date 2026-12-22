import sensorDiagram from './sensor.svg?raw';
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
const signal = element('signal');
signal.innerHTML = sensorDiagram;
function pulse() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  signal.querySelector('.pulse')?.animate(
    [
      { strokeDasharray: '20 100', strokeDashoffset: '20', opacity: 0 },
      { opacity: 1, offset: 0.22 },
      { strokeDasharray: '20 100', strokeDashoffset: '-100', opacity: 0 },
    ],
    450,
  );
}
const nav = document.querySelector('nav')!;
const tabs = nav.querySelectorAll('button');
tabs.forEach((button, index) => {
  button.onclick = () => show(index);
});
const canvas = document.querySelector('canvas')!;
let closeDevice: (() => void) | null = null;
let trial: Trial | null = null;
let busy = false;
let points: Sample[] = [];
let frame = 0;
const active = () => trial && !trial.end;

function show(index: number) {
  document.querySelectorAll('#preview section').forEach((el, i) => {
    (el as HTMLElement).hidden = i !== index;
    tabs[i].setAttribute('aria-pressed', String(i === index));
  });
  window.scrollTo(0, 0);
}
function preview(open: boolean) {
  element('lab').hidden = open;
  element('preview').hidden = !open;
  window.scrollTo(0, 0);
  if (!open) draw();
}
element('previewLink').onclick = () => preview(true);
element('back').onclick = () => preview(false);

function draw() {
  drawWave(canvas, points, trial?.base ?? null);
}
window.addEventListener('resize', draw);

function refresh() {
  frame = 0;
  const p = points.at(-1);
  element('trace').hidden = !p;
  if (p) {
    element('max').textContent = String(p.max);
    element('min').textContent = String(p.min);
    element('amplitude').textContent = String(p.max - p.min);
    element('baseline').hidden = trial?.base == null;
    element('base').textContent = trial?.base?.toFixed(1) ?? '';
  }
  if (trial) {
    const { rows, base, count, interval, end } = trial;
    const seconds = Math.floor((rows.at(-1)?.[0] ?? 0) / 1000);
    element('time').textContent =
      String(Math.floor(seconds / 60)).padStart(2, '0') +
      ':' +
      String(seconds % 60).padStart(2, '0');
    element('count').textContent = String(count);
    element('gap').hidden = !interval;
    element('interval').textContent = String(interval ?? '');
    if (!end) {
      const notice =
        base === null
          ? 'センサーから手を離してください。基準を計測中 ' + rows.length + ' / 40'
          : '準備ができました。センサーを押してください。';
      if (element('notice').textContent !== notice) element('notice').textContent = notice;
    }
  }
  draw();
}

function sample(p: Sample | null) {
  if (trial?.end) return;
  const previousCount = trial?.count;
  trial?.add(p);
  if (trial?.count !== previousCount) pulse();
  if (p) {
    points.push(p);
    if (points.length > 200) points.shift();
  }
  if (!frame) frame = requestAnimationFrame(refresh);
}

function update(message: string) {
  const done = !!trial?.end;
  const empty = !closeDevice && !trial;
  element('intro').hidden = !empty;
  element('measurement').hidden = empty;
  element('previewLink').hidden = !!active();
  element('stats').hidden = !trial;
  element('status').textContent = active() ? '記録中' : closeDevice ? '接続済み' : '未接続';
  element('status').classList.toggle('live', !!closeDevice);
  element('phase').textContent = done
    ? trial?.end === 'interrupted'
      ? '記録中断'
      : '計測結果'
    : active()
      ? '手押し計測'
      : 'ライブ波形';
  element('action').textContent = done ? 'CSVを保存' : active() ? '記録を停止' : '記録を開始';
  element('action').disabled = done && !trial?.rows.length;
  element('disconnect').hidden = !closeDevice;
  element('setup').hidden = !!trial;
  element('next').hidden = element('result').hidden = !done;
  element('reconnect').hidden = !done || !!closeDevice;
  element('notice').textContent = message;
  element('introNote').textContent = message || 'Bluetooth 対応の Soulden を使用します';
  refresh();
}
function stop(reason: string) {
  if (!trial) return;
  trial.end = reason;
  update(
    (reason === 'interrupted' ? '接続が切れました。再読み込みの前に保存してください。 ' : '') +
      trial.rows.length +
      ' 件を記録・除外 ' +
      trial.invalid +
      ' 件',
  );
}
function lost(manual = false) {
  closeDevice = null;
  if (active()) return stop('interrupted');
  if (!trial) points = [];
  update(
    (manual
      ? '機器を切断しました。'
      : '通信が途切れました。機器の電源と距離を確認してください。') +
      (trial ? '記録は保持しています。' : ''),
  );
}
const pair = element('pair');
let attempt = 0;

function connect() {
  preview(false);
  if (closeDevice) {
    element('action').focus();
    return;
  }
  element('cancel').hidden = true;
  const supported = !!bluetooth?.requestDevice;
  element('pairMessage').textContent = supported
    ? 'センサーの電源を入れ、次の画面で「Soulden」を選択してください。'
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
}
element('dismiss').onclick = element('cancel').onclick = dismiss;
pair.oncancel = (e) => {
  e.preventDefault();
  dismiss();
};
element('choose').onclick = async () => {
  if (busy) return;
  const id = ++attempt;
  busy = true;
  element('cancel').hidden = false;
  element('choose').disabled = true;
  element('choose').textContent = '接続中…';
  element('pairMessage').textContent = '機器を選択して、接続が完了するまでお待ちください。';
  try {
    const close = await Device.open(
      (p) => {
        if (id === attempt) sample(p);
      },
      () => {
        if (id === attempt) lost();
      },
    );
    if (id !== attempt) return close();
    closeDevice = close;
    busy = false;
    pair.close();

    update(
      trial
        ? '再接続しました。前の記録を保存してから再計測できます。'
        : '波形を確認し、手を離して記録を開始してください。',
    );
    pulse();
    element('action').focus({ preventScroll: true });
  } catch (e) {
    if (id !== attempt) return;
    busy = false;
    element('pairMessage').textContent =
      e instanceof Error && e.name === 'NotFoundError'
        ? '機器が選択されませんでした。もう一度選択できます。'
        : '接続できませんでした。電源と他の端末との接続を確認してください。';
    element('cancel').hidden = true;
    element('choose').disabled = false;
    element('choose').textContent = 'もう一度選択';
  }
};
element('status').onclick = connect;
element('go').onclick = element('reconnect').onclick = connect;
element('disconnect').onclick = () => {
  if (active() && !confirm('記録を中断して切断しますか？')) return;
  closeDevice?.();
  lost(true);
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
  update(closeDevice ? '素子から手を離してください。' : 'Soulden に接続してください。');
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
    element('setup')
      .querySelectorAll('details')
      .forEach((el) => (el.open = true));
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
update('');
