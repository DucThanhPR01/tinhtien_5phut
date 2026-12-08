# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

"Chia tiền ăn uống" is a meal bill-splitting app with a debt ledger. The owner (the person who usually pays) records meals they paid for. The app tracks how much each friend owes the owner and records repayments, including partial ones. Friends open a secret read-only link to see the debts. All UI text is Vietnamese.

- `app/` is the real app: Vite + React + Tailwind/shadcn on the frontend, Convex on the backend. Work here.
- `index.html` at the root is the original single-file calculator, kept for reference. It has no storage. `guide.md` is its original design plan, in Vietnamese, and includes the hand-check examples.

## Commands (run inside `app/`)

- `npm run dev`: runs `convex dev` (pushes `convexdb/` on save) and Vite at http://localhost:5173.
- `npm test`: runs the Vitest + convex-test suite in `convexdb/*.test.ts`. For a single test: `npx vitest run -t "public link"`.
- `npm run lint`: runs `tsc -b` and then eslint. `npm run build` typechecks and then builds with Vite.
- `npx convex dev --once`: pushes the schema and functions one time, which is a deploy check.
- `npm run deploy`: runs `@convex-dev/static-hosting deploy`. It deploys the prod backend and uploads `dist/`, and the site is served at `https://<deployment>.convex.site`.

The Convex functions folder is `app/convexdb/` (set by `app/convex.json`), not the default `convex/`.

Convex project: `tinhtien-5phut`. Dev deployment is `dynamic-marten-675` (cloud, set in `app/.env.local`). The deployment `small-parakeet-671` belongs to a different project (`haflowers-hoatuoi`), so never push this app to it. Prod deployment is `keen-warbler-698`, live at https://keen-warbler-698.convex.site, with `PASSKEY_RP_ID`/`PASSKEY_ORIGIN` set for that host. `npm run deploy` stops at a confirmation prompt when run non-interactively. In that case run `npx convex deploy -y`, then `npx @convex-dev/static-hosting upload --build --prod`.

`app/CLAUDE.md` and `app/convexdb/_generated/ai/guidelines.md` contain Convex's own rules. Read the guidelines before editing `convexdb/`.

## Architecture

**Auth.** The app uses Convex Auth v2 with username + passkey (`convexdb/auth.ts`, `convexdb/convex.config.ts`). Don't write code from the old Convex Auth API (`convexAuth({providers})`, `authTables`, `JWT_PRIVATE_KEY`). Passkeys are tied to a domain. Production needs `PASSKEY_RP_ID` (the host) and `PASSKEY_ORIGIN` (`https://host`) set on the prod deployment. Local development defaults to `localhost:5173`.

**Ownership model.** Each user has one `ledgers` doc. Every owner-side query and mutation starts with `requireOwnerLedger(ctx)` and checks child docs with `requireFriendInLedger` (both in `convexdb/lib/access.ts`). Never accept a ledger or user id from the client. Errors are thrown as `ConvexError(<Vietnamese string>)`, and `errorMessage()` in `src/lib/format.ts` displays them.

**Balances.** `friends.balance` is denormalized and equals Σ `mealShares.amount` − Σ `payments.amount`. Every mutation that inserts or deletes a meal share or payment must call `adjustBalance()` in the same mutation. Positive means the friend owes the owner. Negative means they overpaid, which `payments.record` allows only with `allowOverpay`.

**Splitting.** `convexdb/lib/split.ts` is pure TypeScript shared by the server and the React UI. The UI imports it via `../../convexdb/lib/split`, and `tsconfig.app.json` includes `convexdb/` for this reason. Amounts are integer đồng, rounded down to 1.000đ per friend, and the owner absorbs the remainder. `quickSplit` is the ported calculator from the original `index.html`: the remainder goes to the top payer, and transfers are matched greedily.

**Public view.** `convexdb/public.ts` has unauthenticated queries keyed by `ledgers.shareToken`. They must never return `ownerId` or any data outside that ledger. Calling `rotateShareToken` invalidates old links. On the frontend, `App.tsx` routes `/s/<token>` to `PublicLedger`, and every other path goes to the signed-in `OwnerApp`. Static hosting provides an SPA fallback for this.

**Frontend.** `src/pages/OwnerApp.tsx` is a tab shell with a bottom nav. The tabs live in `src/pages/owner/`, and the friend detail and payment entry are in `FriendDialog`. Theme colors are in `src/index.css`. The custom Tailwind colors `success` and `owe` are defined in `tailwind.config.js`. Money inputs use `MoneyInput`, which groups digits as 1.000.000, and values are parsed with `parseMoney`.

**Tests.** `convexdb/ledger.test.ts` mocks `getAuthUserId` to return the identity's subject, so tests run without the auth components. Use `t.withIdentity({ subject: userId })` to act as an owner.
