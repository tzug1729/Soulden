import test from 'node:test';
import assert from 'node:assert/strict';
import { StepDetector, stepDefaults, distanceMeters } from '../src/wellness/steps.ts';

test('one step per excursion, with quiet windows and minimum spacing', () => {
  const detector = new StepDetector();
  const readings = [69, 70, 90, 0, 0, 70, 0, 0, 70, 80, 0, 90, 0, 0, 70];
  const hits = readings.flatMap((n, i) => (detector.accept(n, i * 50) ? [i] : []));
  assert.deepEqual(hits, [1, 8, 14]);
});
test('threshold is per detector', () => {
  const sensitive = new StepDetector({ ...stepDefaults, threshold: 30 });
  assert.equal(sensitive.accept(35, 0), true);
  assert.equal(new StepDetector().accept(35, 0), false);
});
test('distance uses the configured step length', () => {
  assert.equal(distanceMeters(6842), 4105.2);
  assert.equal(distanceMeters(2, 65), 1.3);
  assert.equal(distanceMeters(0), 0);
});
