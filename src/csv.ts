import type { Trial } from './session';
export const Csv = (() => {
  const header =
    'session_id,started_at_utc,sensor_id,side,condition,elapsed_ms,max_adc,min_adc,baseline_adc,p2p_adc,contact_event,ambiguous_event,contact_count,interval_ms,estimated_steps,reference_contacts,algorithm_version,press_threshold_adc,release_threshold_adc,quiet_threshold_adc,min_interval_ms,quiet_windows,end_status,invalid_count';
  async function save(trial: Trial, reference: string) {
    const prefix = [trial.id, trial.started, trial.sensor, 'none', trial.condition];
    const suffix = [reference, 'press-v1', ...trial.config, trial.end, trial.invalid];
    const lines = trial.rows.map((row) => [...prefix, ...row, ...suffix].join(','));
    const name =
      'soulden_' +
      trial.started.slice(0, 19).replace('T', '_').replace(/[-:]/g, '') +
      '_' +
      trial.id +
      '.csv';
    const blob = new Blob(['\uFEFF', header, '\r\n', lines.join('\r\n'), '\r\n'], {
      type: 'text/csv;charset=utf-8',
    });
    if (navigator.canShare && navigator.share && navigator.maxTouchPoints > 0) {
      const files = [new File([blob], name, { type: 'text/csv' })];
      if (navigator.canShare({ files })) return navigator.share({ files });
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  return { save };
})();
