import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { cleanName, fail, requireFriendInLedger, requireOwnerLedger } from "./lib/access";
import { friendHistory, friendView, historyItem, listFriends, toFriendView } from "./lib/views";

export const list = query({
  args: {},
  returns: v.array(friendView),
  handler: async (ctx) => {
    const ledger = await requireOwnerLedger(ctx);
    return await listFriends(ctx, ledger._id);
  },
});

export const get = query({
  args: { friendId: v.id("friends") },
  returns: v.object({ friend: friendView, history: v.array(historyItem) }),
  handler: async (ctx, { friendId }) => {
    const ledger = await requireOwnerLedger(ctx);
    const friend = await requireFriendInLedger(ctx, ledger._id, friendId);
    return { friend: toFriendView(friend), history: await friendHistory(ctx, friendId) };
  },
});

async function assertUniqueName(
  ctx: Parameters<typeof listFriends>[0],
  ledgerId: Parameters<typeof listFriends>[1],
  name: string,
  exceptId?: string,
) {
  const all = await listFriends(ctx, ledgerId);
  const clash = all.find((f) => f._id !== exceptId && f.name.toLowerCase() === name.toLowerCase());
  if (clash) fail(`Đã có người tên "${clash.name}".`);
}

export const add = mutation({
  args: { name: v.string() },
  returns: v.id("friends"),
  handler: async (ctx, args) => {
    const ledger = await requireOwnerLedger(ctx);
    const name = cleanName(args.name);
    await assertUniqueName(ctx, ledger._id, name);
    return await ctx.db.insert("friends", {
      ledgerId: ledger._id,
      name,
      balance: 0,
      archived: false,
    });
  },
});

export const rename = mutation({
  args: { friendId: v.id("friends"), name: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const ledger = await requireOwnerLedger(ctx);
    await requireFriendInLedger(ctx, ledger._id, args.friendId);
    const name = cleanName(args.name);
    await assertUniqueName(ctx, ledger._id, name, args.friendId);
    await ctx.db.patch("friends", args.friendId, { name });
    return null;
  },
});

/** Hide a friend from pickers. History and balance are kept. */
export const setArchived = mutation({
  args: { friendId: v.id("friends"), archived: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const ledger = await requireOwnerLedger(ctx);
    await requireFriendInLedger(ctx, ledger._id, args.friendId);
    await ctx.db.patch("friends", args.friendId, { archived: args.archived });
    return null;
  },
});
