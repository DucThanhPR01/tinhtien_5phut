import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  adjustBalance,
  checkDate,
  cleanName,
  fail,
  requireFriendInLedger,
  requireOwnerLedger,
} from "./lib/access";
import { isValidAmount, splitMeal } from "./lib/split";
import { mealView, recentMeals } from "./lib/views";

export const listRecent = query({
  args: { limit: v.optional(v.number()) },
  returns: v.array(mealView),
  handler: async (ctx, { limit }) => {
    const ledger = await requireOwnerLedger(ctx);
    return await recentMeals(ctx, ledger._id, Math.min(Math.max(limit ?? 30, 1), 100));
  },
});

/**
 * Record a meal the owner paid for. Either split equally (`customAmounts`
 * omitted) or use per-friend amounts aligned with `friendIds`.
 */
export const create = mutation({
  args: {
    date: v.string(),
    title: v.string(),
    total: v.number(),
    friendIds: v.array(v.id("friends")),
    includeOwner: v.boolean(),
    customAmounts: v.optional(v.array(v.number())),
  },
  returns: v.id("meals"),
  handler: async (ctx, args) => {
    const ledger = await requireOwnerLedger(ctx);
    const date = checkDate(args.date);
    const title = cleanName(args.title, "Tên bữa");
    if (!isValidAmount(args.total) || args.total <= 0) fail("Tổng tiền không hợp lệ.");
    if (args.friendIds.length === 0) fail("Chọn ít nhất 1 người ăn cùng.");
    if (new Set(args.friendIds).size !== args.friendIds.length) fail("Có người bị chọn trùng.");
    for (const id of args.friendIds) await requireFriendInLedger(ctx, ledger._id, id);

    let amounts: number[];
    let ownerShare: number;
    if (args.customAmounts) {
      if (args.customAmounts.length !== args.friendIds.length) fail("Số tiền từng người không khớp.");
      if (!args.customAmounts.every(isValidAmount)) fail("Số tiền từng người không hợp lệ.");
      amounts = args.customAmounts;
      ownerShare = args.total - amounts.reduce((s, a) => s + a, 0);
      if (ownerShare < 0) fail("Tổng tiền từng người vượt quá tổng bữa.");
    } else {
      const split = splitMeal(args.total, args.friendIds.length, args.includeOwner);
      amounts = args.friendIds.map(() => split.perFriend);
      ownerShare = split.ownerShare;
    }

    const mealId = await ctx.db.insert("meals", {
      ledgerId: ledger._id,
      date,
      title,
      total: args.total,
      ownerShare,
    });
    for (let i = 0; i < args.friendIds.length; i++) {
      const friendId = args.friendIds[i];
      const amount = amounts[i];
      await ctx.db.insert("mealShares", { mealId, ledgerId: ledger._id, friendId, amount });
      await adjustBalance(ctx, friendId, amount);
    }
    return mealId;
  },
});

export const remove = mutation({
  args: { mealId: v.id("meals") },
  returns: v.null(),
  handler: async (ctx, { mealId }) => {
    const ledger = await requireOwnerLedger(ctx);
    const meal = await ctx.db.get("meals", mealId);
    if (meal === null || meal.ledgerId !== ledger._id) fail("Không tìm thấy bữa ăn.");
    const shares = await ctx.db
      .query("mealShares")
      .withIndex("by_mealId", (q) => q.eq("mealId", mealId))
      .take(200);
    for (const s of shares) {
      await adjustBalance(ctx, s.friendId, -s.amount);
      await ctx.db.delete("mealShares", s._id);
    }
    await ctx.db.delete("meals", mealId);
    return null;
  },
});
