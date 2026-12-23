export const stepDefaults = { threshold: 70, minIntervalMs: 250, quietWindows: 2 };
export const defaultStepCm = 60;
export const distanceMeters = (steps: number, stepCm = defaultStepCm) => (steps * stepCm) / 100;

// Input is the peak-to-peak amplitude of a single sampling window.
export class StepDetector {
  private armed = true;
  private quiet = 0;
  private last = -Infinity;
  private readonly options: typeof stepDefaults;
  constructor(options = stepDefaults) {
    this.options = options;
  }
  accept(amplitude: number, elapsedMs: number) {
    const { threshold, minIntervalMs, quietWindows } = this.options;
    if (!Number.isFinite(amplitude) || amplitude < 0) return false;
    if (amplitude <= threshold / 2) {
      if (++this.quiet >= quietWindows) this.armed = true;
      return false;
    }
    this.quiet = 0;
    if (amplitude < threshold || !this.armed) return false;
    this.armed = false;
    if (elapsedMs - this.last < minIntervalMs) return false;
    this.last = elapsedMs;
    return true;
  }
}
