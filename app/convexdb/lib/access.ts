import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

type Ctx = QueryCtx | MutationCtx;

export function fail(message: string): never {
  throw new ConvexError(message);
}

export async function requireUserId(ctx: Ctx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) fail("Bạn cần đăng nhập.");
  return userId;
}

export async function findLedgerByOwner(ctx: Ctx, ownerId: Id<"users">) {
  return await ctx.db
    .query("ledgers")
    .withIndex("by_ownerId", (q) => q.eq("ownerId", ownerId))
    .unique();
}

/** The signed-in owner's ledger. Every owner-side function goes through this. */
export async function requireOwnerLedger(ctx: Ctx): Promise<Doc<"ledgers">> {
  const userId = await requireUserId(ctx);
  const ledger = await findLedgerByOwner(ctx, userId);
  if (ledger === null) fail("Chưa có sổ nợ.");
  return ledger;
}

export async function ledgerByToken(ctx: Ctx, token: string) {
  if (token.length < 16) return null;
  return await ctx.db
    .query("ledgers")
    .withIndex("by_shareToken", (q) => q.eq("shareToken", token))
    .unique();
}

export async function requireFriendInLedger(
  ctx: Ctx,
  ledgerId: Id<"ledgers">,
  friendId: Id<"friends">,
) {
  const friend = await ctx.db.get("friends", friendId);
  if (friend === null || friend.ledgerId !== ledgerId) fail("Không tìm thấy người này.");
  return friend;
}

export function cleanName(raw: string, what = "Tên") {
  const name = raw.trim().replace(/\s+/g, " ");
  if (!name) fail(`${what} không được để trống.`);
  if (name.length > 60) fail(`${what} quá dài.`);
  return name;
}

export function checkDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail("Ngày không hợp lệ.");
  return date;
}

export function newShareToken() {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Keep `friends.balance` in sync; call in the same mutation as the write it reflects. */
export async function adjustBalance(ctx: MutationCtx, friendId: Id<"friends">, delta: number) {
  const friend = await ctx.db.get("friends", friendId);
  if (friend === null) return;
  await ctx.db.patch("friends", friendId, { balance: friend.balance + delta });
}
