# Task: Restrict Import Button to Sales and Income Tabs Only

## Original User Requirement
"here for the consumables entry remove the import button make sure its only available for the sales and income tabs"

## Findings from Repository Inspection
- In `FRONTEND/src/App.jsx` (lines 1214–1217), `isSalesOrIncomeView` is already defined:
  ```js
  const isSalesView = activeNav?.type === 'sales' || activeNav?.type === 'petc-sales';
  const isIncomeView = activeNav?.type === 'income' || activeNav?.type === 'petc-income';
  const isSalesOrIncomeView = isSalesView || isIncomeView;
  ```
- In `FRONTEND/src/App.jsx` (line 3397), the Admin-only `Import` button currently checks `{isAdmin && activeNav && (...)}`, causing it to appear on Consumables, Expenses, Vouchers, Insurance, and All Inventory Files instead of only Sales and Income.

## Relevant File Paths
- `FRONTEND/src/App.jsx`

## Required Implementation
1. Inspect `FRONTEND/src/App.jsx` around lines 1210–1220 and 3394–3412 before editing.
2. Change the `Import` button condition at line 3397 from `{isAdmin && activeNav && (` to `{isAdmin && isSalesOrIncomeView && (`.
3. Keep `Export Excel` available on every folder and keep `ImportRecordsModal` unchanged.

## Explicit Restrictions
- Do NOT perform unrelated refactoring or modify other files.

## Acceptance Criteria
- The `Import` button is only rendered for admins when `isSalesOrIncomeView` is true (Sales and Income tabs).
- The `Import` button is hidden on Consumables, Expenses, Vouchers, Insurance, and All Inventory Files.
- `npm run build` in `FRONTEND/` succeeds with 0 errors.

## Required Tests
- Run `npm run build` in `FRONTEND/` and confirm exit code 0.
