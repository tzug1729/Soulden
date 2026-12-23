import type { Activity, ActivitySource, Daily } from './activity';
import { offset, recent } from './activity';
import { StepDetector, stepDefaults } from './steps';
import type { Sample } from '../session';

type OpenDevice = (
  receive: (p: Sample | null) => void,
  lost: () => void,
) => Promise<() => void>;
const key = 'soulden.walk.v1';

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
      const records = JSON.parse(localStorage.getItem(key) ?? '[]');
      for (const row of records) {
        if (Number.isSafeInteger(row?.steps) && row.steps >= 0 && Number.isFinite(row.date))
          this.days.push({ date: new Date(row.date), steps: row.steps });
      }
    } catch {
      /* Keep in-memory operation available. */
    }
  }
  get connected() {
    return !!this.close;
  }
  get hasHistory() {
    return this.days.some((d) => d.steps !== undefined);
  }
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
  async start(threshold: number) {
    const detector = new StepDetector({ ...stepDefaults, threshold });
    this.close = await this.open(
      (p) => {
        if (this.connected && p && detector.accept(p.max - p.min, performance.now()))
          this.increment(1);
      },
      () => {
        this.close = undefined;
        this.publish();
        this.notify('接続が切れました。歩数の計測を停止しました。');
      },
    );
    this.increment(0);
  }
  stop() {
    this.close?.();
    this.close = undefined;
    if (this.receive) this.publish();
  }
}
