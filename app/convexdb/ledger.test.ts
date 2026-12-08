/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { quickSplit, splitMeal } from "./lib/split";

// Convex Auth resolves the user through its session component; in tests we
// treat the identity's subject as the user id instead.
vi.mock("@convex-dev/auth/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@convex-dev/auth/server")>()),
  getAuthUserId: async (ctx: { auth: { getUserIdentity: () => Promise<{ subject: string } | null> } }) =>
    (await ctx.auth.getUserIdentity())?.subject ?? null,
}));

const modules = import.meta.glob("./**/*.ts");

async function setup() {
  const t = convexTest(schema, modules);
  const userId = await t.run((ctx) => ctx.db.insert("users", {}));
  const owner = t.withIdentity({ subject: userId });
  await owner.mutation(api.ledger.ensureMine, {});
  const add = (name: string) => owner.mutation(api.friends.add, { name });
  const balances = async () =>
    Object.fromEntries((await owner.query(api.friends.list, {})).map((f) => [f.name, f.balance]));
  return { t, owner, add, balances };
}

describe("split", () => {
  test("rounds to 1.000đ and owner takes the remainder", () => {
    expect(splitMeal(1_000_000, 2, true)).toEqual({ perFriend: 333_000, ownerShare: 334_000 });
    expect(splitMeal(600_000, 2, true)).toEqual({ perFriend: 200_000, ownerShare: 200_000 });
    expect(splitMeal(500_000, 2, false)).toEqual({ perFriend: 250_000, ownerShare: 0 });
    expect(splitMeal(100_500, 2, false)).toEqual({ perFriend: 50_000, ownerShare: 500 });
  });

  test("quick split matches the guide.md examples", () => {
    const r1 = quickSplit([
      { name: "An", paid: 1_000_000 },
      { name: "Bình", paid: 0 },
      { name: "Chi", paid: 0 },
    ]);
    expect(r1.transfers).toEqual([
      { from: "Bình", to: "An", amt: 333_000 },
      { from: "Chi", to: "An", amt: 333_000 },
    ]);
    const r2 = quickSplit([
      { name: "An", paid: 300_000 },
      { name: "Bình", paid: 300_000 },
      { name: "Chi", paid: 0 },
    ]);
    expect(r2.transfers).toEqual([
      { from: "Chi", to: "An", amt: 100_000 },
      { from: "Chi", to: "Bình", amt: 100_000 },
    ]);
    expect(quickSplit([{ name: "A", paid: 5000 }, { name: "B", paid: 5000 }]).transfers).toEqual([]);
  });
});

describe("ledger", () => {
  test("meals add debt, partial payments reduce it, deletes revert", async () => {
    const { owner, add, balances } = await setup();
    const binh = await add("Bình");
    const chi = await add("Chi");

    const meal = await owner.mutation(api.meals.create, {
      date: "2026-12-01",
      title: "Lẩu",
      total: 1_000_000,
      friendIds: [binh, chi],
      includeOwner: true,
    });
    expect(await balances()).toEqual({ Bình: 333_000, Chi: 333_000 });

    await owner.mutation(api.meals.create, {
      date: "2026-12-02",
      title: "Cà phê",
      total: 150_000,
      friendIds: [binh],
      includeOwner: false,
      customAmounts: [90_000],
    });
    expect(await balances()).toEqual({ Bình: 423_000, Chi: 333_000 });

    const pay = await owner.mutation(api.payments.record, {
      friendId: binh,
      amount: 200_000,
      date: "2026-12-03",
      note: "CK",
    });
    expect((await balances())["Bình"]).toBe(223_000);

    await expect(
      owner.mutation(api.payments.record, { friendId: chi, amount: 400_000, date: "2026-12-03", note: "" }),
    ).rejects.toThrow(/lớn hơn số đang nợ/);

    await owner.mutation(api.payments.remove, { paymentId: pay });
    await owner.mutation(api.meals.remove, { mealId: meal });
    expect(await balances()).toEqual({ Bình: 90_000, Chi: 0 });

    const detail = await owner.query(api.friends.get, { friendId: binh });
    expect(detail.history.map((h) => h.title)).toEqual(["Cà phê"]);
  });

  test("public link is read-only and scoped to the token", async () => {
    const { t, owner, add } = await setup();
    const binh = await add("Bình");
    await owner.mutation(api.meals.create, {
      date: "2026-12-01",
      title: "Phở",
      total: 100_000,
      friendIds: [binh],
      includeOwner: true,
    });
    const ledger = (await owner.query(api.ledger.getMine, {}))!;

    const view = await t.query(api.public.ledger, { token: ledger.shareToken });
    expect(view?.friends.map((f) => [f.name, f.balance])).toEqual([["Bình", 50_000]]);
    expect(await t.query(api.public.ledger, { token: "0".repeat(36) })).toBeNull();

    // Anonymous callers cannot write.
    await expect(t.mutation(api.friends.add, { name: "X" })).rejects.toThrow(/đăng nhập/);

    // Rotating invalidates the old link.
    await owner.mutation(api.ledger.rotateShareToken, {});
    expect(await t.query(api.public.ledger, { token: ledger.shareToken })).toBeNull();
  });

  test("owners cannot touch each other's data", async () => {
    const a = await setup();
    const binh = await a.add("Bình");
    const userB = await a.t.run((ctx) => ctx.db.insert("users", {}));
    const b = a.t.withIdentity({ subject: userB });
    await b.mutation(api.ledger.ensureMine, {});
    await expect(
      b.mutation(api.payments.record, { friendId: binh, amount: 1000, date: "2026-12-01", note: "" }),
    ).rejects.toThrow(/Không tìm thấy/);
    await expect(b.query(api.friends.get, { friendId: binh })).rejects.toThrow(/Không tìm thấy/);
  });
});
