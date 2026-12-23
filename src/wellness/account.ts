import { defaultStepCm, stepDefaults } from './steps';
export const maxGoal = 100000;
export interface Account {
  name: string;
  goal: number;
  stepCm: number;
  threshold: number;
}
const key = 'soulden.settings.v1';
export function loadAccount(): Account {
  const result: Account = {
    name: 'ゲスト',
    goal: 10000,

    stepCm: defaultStepCm,
    threshold: stepDefaults.threshold,
  };
  try {
    const data = JSON.parse(
      localStorage.getItem(key) ?? localStorage.getItem('soulden.wellness.demo.v1') ?? 'null',
    );
    if (typeof data?.name === 'string' && data.name.trim())
      result.name = data.name.slice(0, 12);
    if (Number.isInteger(data?.goal) && data.goal > 0 && data.goal <= maxGoal)
      result.goal = data.goal;
    if (Number.isInteger(data?.stepCm) && data.stepCm > 0 && data.stepCm <= 300)
      result.stepCm = data.stepCm;
    if (Number.isInteger(data?.threshold) && data.threshold > 0 && data.threshold <= 4095)
      result.threshold = data.threshold;
  } catch {
    /* Browser storage may be unavailable. */
  }
  return result;
}
export function persist(account: Account) {
  localStorage.setItem(key, JSON.stringify(account));
}
