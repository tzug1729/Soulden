import type { Activity, ActivitySource, Daily } from './activity';
import { offset, recent } from './activity';
import { Recording } from './recording';
import type { Sample } from '../session';

type OpenDevice = (
  receive: (p: Sample | null) => void,
  lost: () => void,
) => Promise<() => void>;
const key = 'soulden.walk.v2';

export class Walking implements ActivitySource {
  private days: Daily[] = [];
  private receive?: (a: Activity) => void;
  private close?: () => void;
  private timer?: number;
  constructor(
    private open: OpenDevice,
    private notify: (msg: string) => void,
  ) {
    try {
      // v1 created zero-step days on connection, even without a notification.
      const current = localStorage.getItem(key);
      const records = JSON.parse(current ?? localStorage.getItem('soulden.walk.v1') ?? '[]');
      for (const row of records) {
        if (
          Number.isSafeInteger(row?.steps) &&
          (row.steps > 0 || (row.steps === 0 && current !== null)) &&
          Number.isFinite(row.date)
        )
          this.days.push({ date: new Date(row.date), steps: row.steps });
      }
    } catch {
      /* Keep in-memory operation available. */
    }
  }
  get connected() {
    return !!this.close;
  }
  recording?: Recording;
  private attempt = 0;
  subscribe(receive: (a: Activity) => void) {
    this.receive = receive;
    this.publish();
    return () => {
      this.receive = undefined;
      clearTimeout(this.timer);
      this.stop();
    };
  }
  private publish() {
    const asOf = new Date();
    const snapshot: Activity = {
      asOf,
      origin: 'estimated',
      connected: this.connected,
      days: this.days,
      recording: this.recording,
    };
    this.days = recent(snapshot, 28).filter((d) => d.steps !== undefined);
    this.receive?.({ ...snapshot, days: this.days });
    clearTimeout(this.timer);
    if (this.receive)
      this.timer = window.setTimeout(
        () => this.publish(),
        offset(asOf, 1).getTime() - asOf.getTime(),
      );
  }
  private increment(by: number) {
    const date = offset(new Date(), 0);
    const steps = this.days.find((d) => +d.date === +date)?.steps ?? 0;
    this.days = [...this.days.filter((d) => +d.date !== +date), { date, steps: steps + by }];
    this.publish();
    try {
      localStorage.setItem(
        key,
        JSON.stringify(this.days.map((d) => ({ date: +d.date, steps: d.steps }))),
      );
    } catch {
      this.notify('歩数はこの画面を開いている間のみ保持されます。');
    }
  }

  async start(threshold: number, stepCm: number) {
    const id = ++this.attempt;
    const close = await this.open(
      (p) => {
        if (id !== this.attempt || !this.connected || !this.recording) return;
        const first = this.recording.count === 0;
        const hit = this.recording.add(p);
        if (hit) this.increment(1);
        else if (p && this.days.at(-1)?.date.toDateString() !== new Date().toDateString())
          this.increment(0);
        else if (first || (p && this.recording.count - this.recording.invalid === 1))
          this.publish();
      },
      () => {
        if (id !== this.attempt) return;
        this.stop('disconnected');
        this.notify(
          this.recording?.count
            ? '接続が切れました。波形タブから受信済みの記録を保存できます。'
            : '通知を受信する前に接続が切れました。',
        );
      },
    );
    if (id !== this.attempt) return close();
    this.close = close;
    this.recording = new Recording(threshold, stepCm);
    this.publish();
  }
  stop(reason: 'stopped' | 'disconnected' = 'stopped') {
    this.attempt++;
    this.close?.();
    this.close = undefined;
    if (this.recording && !this.recording.end) this.recording.end = reason;
    if (this.receive) this.publish();
  }
}
