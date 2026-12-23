import type { Sample } from '../session';
import { StepDetector, stepDefaults, distanceMeters } from './steps';

interface WindowRow {
  ms: number;
  sample: Sample | null;
  hit: boolean;
  steps: number;
}

// One trial per connection. Timestamps use browser receipt time, not the device clock.
export class Recording {
  readonly started = new Date();
  private startMs = performance.now();
  private detector: StepDetector;
  private rows: WindowRow[] = [];
  readonly trace: Sample[] = [];
  steps = 0;
  invalid = 0;
  end: 'stopped' | 'disconnected' | undefined;
  saved = false;
  constructor(
    readonly threshold: number,
    readonly stepCm: number,
  ) {
    this.detector = new StepDetector({ ...stepDefaults, threshold });
  }
  get count() {
    return this.rows.length;
  }
  get unsaved() {
    return this.count > 0 && !this.saved;
  }
  add(sample: Sample | null, received = performance.now()) {
    if (this.end) return false;
    const ms = Math.round(received - this.startMs);
    const hit = sample !== null && this.detector.accept(sample.max - sample.min, ms);
    if (hit) this.steps++;
    if (sample) {
      this.trace.push(sample);
      if (this.trace.length > 200) this.trace.shift();
    } else this.invalid++;
    this.rows.push({ ms, sample, hit, steps: this.steps });
    return hit;
  }
  csv() {
    const { minIntervalMs, quietWindows } = stepDefaults;
    return [
      'started_at_utc,source,condition,window_index,received_elapsed_ms,valid,max_adc,min_adc,p2p_adc,step_event,estimated_steps,step_cm,estimated_distance_m,threshold_adc,quiet_threshold_adc,quiet_windows,min_interval_ms,algorithm,end_status',
      ...this.rows.map(({ ms, sample, hit, steps }, i) =>
        [
          this.started.toISOString(),
          'pvdf_single',
          'walking',
          i + 1,
          ms,
          Number(!!sample),
          sample?.max,
          sample?.min,
          sample ? sample.max - sample.min : '',
          Number(hit),
          steps,
          this.stepCm,
          distanceMeters(steps, this.stepCm),
          this.threshold,
          this.threshold / 2,
          quietWindows,
          minIntervalMs,
          'p2p-v1',
          this.end ?? 'active',
        ].join(','),
      ),
    ].join('\r\n');
  }
}
