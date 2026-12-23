import { defaultStepCm, stepDefaults } from './steps';
export const catalog = [
  { id: 'latte', title: 'カフェラテ', cost: 500 },
  { id: 'smoothie', title: 'スムージー', cost: 600 },
];
export type Offer = (typeof catalog)[number];
export const initialPoints = 1280;
export const weeklyGoal = 50000;
export const maxGoal = 100000;
export interface Account {
  name: string;
  goal: number;
  stepCm: number;
  threshold: number;
  orders: Offer[];
}
export const balanceOf = (account: Account) =>
  initialPoints - account.orders.reduce((total, o) => total + o.cost, 0);
export function redeem(account: Account, id: string) {
  const offer = catalog.find((o) => o.id === id);
  if (!offer || offer.cost > balanceOf(account)) return false;
  account.orders.push({ ...offer });
  return true;
}
const key = 'soulden.wellness.demo.v1';
export function loadAccount(): Account {
  const result: Account = {
    name: 'ゲスト',
    goal: 10000,
    orders: [],
    stepCm: defaultStepCm,
    threshold: stepDefaults.threshold,
  };
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (typeof data?.name === 'string' && data.name.trim())
      result.name = data.name.slice(0, 12);
    if (Number.isInteger(data?.goal) && data.goal > 0 && data.goal <= maxGoal)
      result.goal = data.goal;
    if (Number.isInteger(data?.stepCm) && data.stepCm > 0 && data.stepCm <= 300)
      result.stepCm = data.stepCm;
    if (Number.isInteger(data?.threshold) && data.threshold > 0 && data.threshold <= 4095)
      result.threshold = data.threshold;
    if (Array.isArray(data?.orders)) {
      for (const order of data.orders) {
        if (
          typeof order?.title === 'string' &&
          typeof order.id === 'string' &&
          Number.isSafeInteger(order.cost) &&
          order.cost > 0 &&
          order.cost <= balanceOf(result)
        )
          result.orders.push(order);
      }
    }
  } catch {
    /* Browser storage may be unavailable. */
  }
  return result;
}
export function persist(account: Account) {
  localStorage.setItem(key, JSON.stringify(account));
}
