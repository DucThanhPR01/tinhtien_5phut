import { v } from "convex/values";
import type { QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

// Shapes returned to the client (shared by owner and public queries).

export const friendView = v.object({
  _id: v.id("friends"),
  name: v.string(),
  balance: v.number(),
  archived: v.boolean(),
});

export const mealView = v.object({
  _id: v.id("meals"),
  date: v.string(),
  title: v.string(),
  total: v.number(),
  ownerShare: v.number(),
  shares: v.array(v.object({ friendId: v.id("friends"), name: v.string(), amount: v.number() })),
});

export const paymentView = v.object({
  _id: v.id("payments"),
  friendId: v.id("friends"),
  name: v.string(),
  amount: v.number(),
  date: v.string(),
  note: v.string(),
});

export const historyItem = v.union(
  v.object({
    kind: v.literal("meal"),
    id: v.id("meals"),
    date: v.string(),
    title: v.string(),
    amount: v.number(),
    createdAt: v.number(),
  }),
  v.object({
    kind: v.literal("payment"),
    id: v.id("payments"),
    date: v.string(),
    title: v.string(),
    amount: v.number(),
    createdAt: v.number(),
  }),
);

export const toFriendView = (f: Doc<"friends">) => ({
  _id: f._id,
  name: f.name,
  balance: f.balance,
  archived: f.archived,
});

export async function listFriends(ctx: QueryCtx, ledgerId: Id<"ledgers">) {
  const friends = await ctx.db
    .query("friends")
    .withIndex("by_ledgerId", (q) => q.eq("ledgerId", ledgerId))
    .take(500);
  return friends
    .map(toFriendView)
    .sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name, "vi"));
}

async function friendName(ctx: QueryCtx, cache: Map<Id<"friends">, string>, id: Id<"friends">) {
  let name = cache.get(id);
  if (name === undefined) {
    name = (await ctx.db.get("friends", id))?.name ?? "?";
    cache.set(id, name);
  }
  return name;
}

export async function toMealView(
  ctx: QueryCtx,
  meal: Doc<"meals">,
  cache = new Map<Id<"friends">, string>(),
) {
  const shares = await ctx.db
    .query("mealShares")
    .withIndex("by_mealId", (q) => q.eq("mealId", meal._id))
    .take(200);
  return {
    _id: meal._id,
    date: meal.date,
    title: meal.title,
    total: meal.total,
    ownerShare: meal.ownerShare,
    shares: await Promise.all(
      shares.map(async (s) => ({
        friendId: s.friendId,
        name: await friendName(ctx, cache, s.friendId),
        amount: s.amount,
      })),
    ),
  };
}

export async function recentMeals(ctx: QueryCtx, ledgerId: Id<"ledgers">, limit: number) {
  const meals = await ctx.db
    .query("meals")
    .withIndex("by_ledgerId_and_date", (q) => q.eq("ledgerId", ledgerId))
    .order("desc")
    .take(limit);
  const cache = new Map<Id<"friends">, string>();
  return await Promise.all(meals.map((m) => toMealView(ctx, m, cache)));
}

export async function recentPayments(ctx: QueryCtx, ledgerId: Id<"ledgers">, limit: number) {
  const payments = await ctx.db
    .query("payments")
    .withIndex("by_ledgerId_and_date", (q) => q.eq("ledgerId", ledgerId))
    .order("desc")
    .take(limit);
  const cache = new Map<Id<"friends">, string>();
  return await Promise.all(
    payments.map(async (p) => ({
      _id: p._id,
      friendId: p.friendId,
      name: await friendName(ctx, cache, p.friendId),
      amount: p.amount,
      date: p.date,
      note: p.note,
    })),
  );
}

/** Timeline for one friend: meals (+debt) and payments (−debt), newest first. */
export async function friendHistory(ctx: QueryCtx, friendId: Id<"friends">) {
  const shares = await ctx.db
    .query("mealShares")
    .withIndex("by_friendId", (q) => q.eq("friendId", friendId))
    .order("desc")
    .take(200);
  const payments = await ctx.db
    .query("payments")
    .withIndex("by_friendId", (q) => q.eq("friendId", friendId))
    .order("desc")
    .take(200);

  const items = [];
  for (const s of shares) {
    const meal = await ctx.db.get("meals", s.mealId);
    if (meal === null) continue;
    items.push({
      kind: "meal" as const,
      id: meal._id,
      date: meal.date,
      title: meal.title,
      amount: s.amount,
      createdAt: meal._creationTime,
    });
  }
  for (const p of payments) {
    items.push({
      kind: "payment" as const,
      id: p._id,
      date: p.date,
      title: p.note || "Trả nợ",
      amount: p.amount,
      createdAt: p._creationTime,
    });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}
