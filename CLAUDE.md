# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A single-file web app, "Chia tiền ăn uống", that splits a group meal bill. Each person enters the total they paid. The app splits the total equally, shows each person's balance, and suggests who should transfer money to whom. The UI and all user-facing text are in Vietnamese.

`guide.md` is the original design plan, in Vietnamese. Read it for the agreed decisions and the hand-check examples.

## Constraints (agreed with the user)

- Keep everything in `index.html`: plain HTML, CSS and JS, no libraries, no build step. The file must work when opened directly by double-click (`file://`).
- Nothing is saved; reloading clears all data. Do not add localStorage or a backend unless the user asks.
- Round amounts to 1.000đ. Format money with `n.toLocaleString('vi-VN') + 'đ'`.
- The layout must stay responsive for phones.

## Running / testing

There are no build, lint or test commands. Open `index.html` in Chrome or Edge, and use DevTools mobile mode to check the phone layout.

Manual test cases from `guide.md`:
- An 600.000, Bình 0, Chi 0 → 200.000 each; Bình → An 200.000; Chi → An 200.000.
- An 1.000.000, Bình 0, Chi 0 → base 333.000; An covers the 1.000 remainder (334.000); Bình → An 333.000; Chi → An 333.000.
- An 300.000, Bình 300.000, Chi 0 → Chi → An 100.000; Chi → Bình 100.000.
- Everyone paid the same → "Không ai cần chuyển tiền".
- Error cases: only 1 person, total = 0, a negative amount, an amount with no name. Blank rows are skipped silently. Duplicate names (case-insensitive) are also rejected.

## Code structure (the `<script>` in index.html)

The flow is `readPeople()` → `calculate(people)` → `render(people, result)`. Validation errors are thrown as `Error` with a Vietnamese message. The click handler for "Tính tiền" catches them and shows them in `#error`.

`calculate()`:
- `base = floor(total / n / 1000) * 1000`. The remainder (`total - base*n`) goes entirely to the person who paid the most. This keeps the sum of shares equal to the total, and every transfer stays a whole multiple of 1.000đ.
- `balance = paid - share`: positive means the person gets money back, negative means they owe.
- Transfers use a greedy two-pointer match. Debtors and creditors are each sorted by amount, largest first. This produces at most n−1 transfers.

User-entered names are inserted into `innerHTML`, so always pass them through `esc()`.
