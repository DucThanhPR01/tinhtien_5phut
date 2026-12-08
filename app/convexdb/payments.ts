import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  adjustBalance,
  checkDate,
  fail,
  requireFriendInLedger,
  requireOwnerLedger,
} from "./lib/access";
import { isValidAmount } from "./lib/split";
import { paymentView, recentPayments } from "./lib/views";

export const listRecent = query({
  args: { limit: v.optional(v.number()) },
  returns: v.array(paymentView),
  handler: async (ctx, { limit }) => {
    const ledger = await requireOwnerLedger(ctx);
    return await recentPayments(ctx, ledger._id, Math.min(Math.max(limit ?? 30, 1), 100));
  },
});

/** A friend paid the owner back (fully or partially). */
export const record = mutation({
  args: {
    friendId: v.id("friends"),
    amount: v.number(),
    date: v.string(),
    note: v.string(),
    allowOverpay: v.optional(v.boolean()),
  },
  returns: v.id("payments"),
  handler: async (ctx, args) => {
    const ledger = await requireOwnerLedger(ctx);
    const friend = await requireFriendInLedger(ctx, ledger._id, args.friendId);
    if (!isValidAmount(args.amount) || args.amount <= 0) fail("Số tiền không hợp lệ.");
    if (args.amount > friend.balance && !args.allowOverpay) {
      fail(`Số tiền lớn hơn số đang nợ của ${friend.name}.`);
    }
    const note = args.note.trim().slice(0, 120);
    const id = await ctx.db.insert("payments", {
      ledgerId: ledger._id,
      friendId: args.friendId,
      amount: args.amount,
      date: checkDate(args.date),
      note,
    });
    await adjustBalance(ctx, args.friendId, -args.amount);
    return id;
  },
});

export const remove = mutation({
  args: { paymentId: v.id("payments") },
  returns: v.null(),
  handler: async (ctx, { paymentId }) => {
    const ledger = await requireOwnerLedger(ctx);
    const payment = await ctx.db.get("payments", paymentId);
    if (payment === null || payment.ledgerId !== ledger._id) fail("Không tìm thấy khoản trả.");
    await adjustBalance(ctx, payment.friendId, payment.amount);
    await ctx.db.delete("payments", paymentId);
    return null;
  },
});
