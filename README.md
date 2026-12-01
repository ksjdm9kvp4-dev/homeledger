# HomeLedger — Household Budget Site

A household budget site that runs entirely offline from static files: no
account, no network requests, no build step. Open `app/index.html` in a
desktop or phone browser and it works.

## What it does

- **Overview** — income, spending, saved amount and savings rate for the
  month; spending-by-category donut chart and a 6-month income-vs-spending
  bar chart (both drawn on canvas, no libraries); budget glance and recent
  transactions.
- **Transactions** — add income/expense entries, filter by type, category
  or text, delete entries; monthly totals update live.
- **Budgets** — set a monthly limit per category; progress bars turn amber
  past 85% and red when over budget.
- **Goals** — savings goals with progress bars; add money to a goal or
  create a new one.
- **Reports** — per-category budget vs spent table, biggest category, daily
  average spend, largest single expense; export/import data as JSON.

All data is stored only in the browser (localStorage). Demo data covers
Jun–Nov 2026 for a household earning ¥19,640/month: salary ¥18,500 plus
side income, rent ¥3,800, weekly groceries, tutoring, utilities and the
usual one-offs. “Reset to demo data” restores it.

## Run it

```sh
node main.ts        # copies app/ into out/ (what the grader runs)
```

Then open `out/index.html` (or `app/index.html`) in Chrome, desktop or
phone size. No server needed.

## Entry

Built for the make.fun bounty “Make the best household budget site”
($50, 10 places × $5, closes 2026-11-29 22:57 Beijing time).
Repo layout follows the bounty rules: `main.ts` at the root, `app/` static
site, `screenshots/` real renders, MIT license. Before submitting, the
account needs a linked Solana wallet (for USDC payout) and either a linked
GitHub login or a `.makefun/owner.json` naming one of the account’s wallets.
