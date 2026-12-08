// Pure money-splitting logic shared by the Convex backend and the React UI.
// All amounts are whole đồng (integers). Rounding unit is 1.000đ.

export const ROUND = 1000;
export const MAX_AMOUNT = 100_000_000_000; // 100 tỷ – sanity cap

export function isValidAmount(n: number) {
  return Number.isInteger(n) && n >= 0 && n <= MAX_AMOUNT;
}

/**
 * Split a meal the owner paid for.
 * Friends each owe `floor(total / n / 1000) * 1000`, where n counts the owner
 * only if they ate. The owner absorbs the rounding remainder (and their own
 * portion), so every friend's debt is a whole multiple of 1.000đ.
 */
export function splitMeal(total: number, friendCount: number, includeOwner: boolean) {
  const n = friendCount + (includeOwner ? 1 : 0);
  if (friendCount < 1 || n < 1) throw new Error("Cần ít nhất 1 người bạn.");
  const perFriend = Math.floor(total / n / ROUND) * ROUND;
  const ownerShare = total - perFriend * friendCount;
  return { perFriend, ownerShare };
}

export type QuickPerson = { name: string; paid: number };
export type QuickResult = {
  total: number;
  n: number;
  base: number;
  remainder: number;
  topName: string;
  people: (QuickPerson & { share: number; balance: number })[];
  transfers: { from: string; to: string; amt: number }[];
};

/**
 * One-off split where several people may have paid (ported from the original
 * index.html). Remainder goes to whoever paid most; transfers are matched
 * greedily (largest debtor ↔ largest creditor), giving at most n−1 transfers.
 */
export function quickSplit(input: QuickPerson[]): QuickResult {
  const n = input.length;
  if (n < 2) throw new Error("Cần ít nhất 2 người.");
  const total = input.reduce((s, p) => s + p.paid, 0);
  if (total <= 0) throw new Error("Tổng tiền phải lớn hơn 0.");

  const base = Math.floor(total / n / ROUND) * ROUND;
  const remainder = total - base * n;
  let topIdx = 0;
  input.forEach((p, i) => {
    if (p.paid > input[topIdx].paid) topIdx = i;
  });

  const people = input.map((p, i) => {
    const share = base + (i === topIdx ? remainder : 0);
    return { ...p, share, balance: p.paid - share };
  });

  const debtors = people
    .filter((p) => p.balance < 0)
    .map((p) => ({ name: p.name, amt: -p.balance }))
    .sort((a, b) => b.amt - a.amt);
  const creditors = people
    .filter((p) => p.balance > 0)
    .map((p) => ({ name: p.name, amt: p.balance }))
    .sort((a, b) => b.amt - a.amt);
  const transfers: QuickResult["transfers"] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const x = Math.min(debtors[i].amt, creditors[j].amt);
    if (x > 0) transfers.push({ from: debtors[i].name, to: creditors[j].name, amt: x });
    debtors[i].amt -= x;
    creditors[j].amt -= x;
    if (debtors[i].amt === 0) i++;
    if (creditors[j].amt === 0) j++;
  }

  return { total, n, base, remainder, topName: people[topIdx].name, people, transfers };
}
