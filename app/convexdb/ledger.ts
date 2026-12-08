import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import {
  cleanName,
  findLedgerByOwner,
  newShareToken,
  requireOwnerLedger,
  requireUserId,
} from "./lib/access";

const ledgerView = v.object({ _id: v.id("ledgers"), name: v.string(), shareToken: v.string() });

/** The signed-in owner's ledger, or null if not signed in / not created yet. */
export const getMine = query({
  args: {},
  returns: v.union(ledgerView, v.null()),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const ledger = await findLedgerByOwner(ctx, userId);
    return ledger && { _id: ledger._id, name: ledger.name, shareToken: ledger.shareToken };
  },
});

/** Create the owner's ledger on first sign-in (idempotent). */
export const ensureMine = mutation({
  args: {},
  returns: v.id("ledgers"),
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const existing = await findLedgerByOwner(ctx, userId);
    if (existing) return existing._id;
    return await ctx.db.insert("ledgers", {
      ownerId: userId,
      name: "Tính tiền 5 phút",
      shareToken: newShareToken(),
    });
  },
});

export const rename = mutation({
  args: { name: v.string() },
  returns: v.null(),
  handler: async (ctx, { name }) => {
    const ledger = await requireOwnerLedger(ctx);
    await ctx.db.patch("ledgers", ledger._id, { name: cleanName(name, "Tên sổ") });
    return null;
  },
});

/** Invalidate the old public link and issue a new one. */
export const rotateShareToken = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    const ledger = await requireOwnerLedger(ctx);
    const shareToken = newShareToken();
    await ctx.db.patch("ledgers", ledger._id, { shareToken });
    return shareToken;
  },
});
