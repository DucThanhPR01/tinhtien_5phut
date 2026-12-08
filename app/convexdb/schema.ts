import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({}),

  // One ledger per owner. `shareToken` is the secret in the public read-only link.
  ledgers: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    shareToken: v.string(),
  })
    .index("by_ownerId", ["ownerId"])
    .index("by_shareToken", ["shareToken"]),

  // `balance` = Σ mealShares.amount − Σ payments.amount (what the friend owes the owner).
  // Kept in sync inside every mutation that touches shares or payments.
  friends: defineTable({
    ledgerId: v.id("ledgers"),
    name: v.string(),
    balance: v.number(),
    archived: v.boolean(),
  }).index("by_ledgerId", ["ledgerId"]),

  meals: defineTable({
    ledgerId: v.id("ledgers"),
    date: v.string(), // YYYY-MM-DD
    title: v.string(),
    total: v.number(),
    ownerShare: v.number(), // what the owner bears (own portion + rounding remainder)
  }).index("by_ledgerId_and_date", ["ledgerId", "date"]),

  mealShares: defineTable({
    mealId: v.id("meals"),
    ledgerId: v.id("ledgers"),
    friendId: v.id("friends"),
    amount: v.number(),
  })
    .index("by_mealId", ["mealId"])
    .index("by_friendId", ["friendId"]),

  payments: defineTable({
    ledgerId: v.id("ledgers"),
    friendId: v.id("friends"),
    amount: v.number(),
    date: v.string(), // YYYY-MM-DD
    note: v.string(),
  })
    .index("by_friendId", ["friendId"])
    .index("by_ledgerId_and_date", ["ledgerId", "date"]),
});
