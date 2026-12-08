import { v } from "convex/values";
import { query } from "./_generated/server";
import { ledgerByToken } from "./lib/access";
import {
  friendHistory,
  friendView,
  historyItem,
  listFriends,
  mealView,
  paymentView,
  recentMeals,
  recentPayments,
  toFriendView,
} from "./lib/views";

// Read-only, unauthenticated views keyed by the ledger's secret share token.
// Never return ownerId or anything outside the token's ledger.

export const ledger = query({
  args: { token: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      name: v.string(),
      friends: v.array(friendView),
      meals: v.array(mealView),
      payments: v.array(paymentView),
    }),
  ),
  handler: async (ctx, { token }) => {
    const ledger = await ledgerByToken(ctx, token);
    if (ledger === null) return null;
    const friends = (await listFriends(ctx, ledger._id)).filter(
      (f) => !f.archived || f.balance !== 0,
    );
    return {
      name: ledger.name,
      friends,
      meals: await recentMeals(ctx, ledger._id, 20),
      payments: await recentPayments(ctx, ledger._id, 20),
    };
  },
});

export const friend = query({
  args: { token: v.string(), friendId: v.id("friends") },
  returns: v.union(v.null(), v.object({ friend: friendView, history: v.array(historyItem) })),
  handler: async (ctx, { token, friendId }) => {
    const ledger = await ledgerByToken(ctx, token);
    if (ledger === null) return null;
    const friend = await ctx.db.get("friends", friendId);
    if (friend === null || friend.ledgerId !== ledger._id) return null;
    return { friend: toFriendView(friend), history: await friendHistory(ctx, friendId) };
  },
});
