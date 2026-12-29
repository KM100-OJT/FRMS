# Task: Make All Recently Implemented Features Responsive in Mobile View

## Original User Requirement
"since we implemented new features within the system, make it all responsive in mobile view"

## Findings from Repository Inspection
1. **`FRONTEND/src/components/modals/ImportRecordsModal.jsx`:**
   - Header (`lines 198–255`): Left title+subtitle `<View>` lacks `flex: 1, minWidth: 0`, so long subtitle text can crowd/push the `X` close button on narrow phones (`320px–400px`). Padding is fixed at `20`.
   - Body (`line 259`): Fixed `padding: 20` instead of `isMobile ? 14 : 20`.
   - Step 2 action buttons (`Download Template`, `Select Files`): On mobile, buttons should size cleanly (`width: isMobile ? '100%' : undefined` container with `flex: isMobile ? 1 : undefined` on buttons).
   - Uploaded file chips (`lines 410–442`): Fixed `maxWidth: 180` on filename can clip or feel cramped; on `isMobile`, make each chip full-width (`width: '100%'`) with `flex: 1, minWidth: 0` on the filename.
   - Footer (`lines 606–667`): Fixed `paddingHorizontal: 20`; on `isMobile`, give `Cancel` and `Import ...` buttons balanced layout (`flex: 1` on primary button) so long button labels never overflow.
2. **`FRONTEND/src/components/documents/ConsumablesTableView.jsx`:**
   - ScrollView `padding: 16` -> `padding: isMobile ? 12 : 16`.
   - `ConsumablesDonutCard`: Hardcoded `220x220` donut -> `const donutSize = isMobile ? 185 : 220` so it fits comfortably on narrow mobile screens (`320px+`).
   - `ConsumablesRecordTable`: Currently only renders a `minWidth: 1080` horizontal-scroll table even on mobile! Pass `isMobile={isMobile}` to `ConsumablesRecordTable` and render clean, stacked **mobile cards** when `isMobile` is `true` (showing item #, particulars, stock badge, amount, date, supplier, OR/SI #, qty + unit measure, unit cost, and touch-friendly View / Edit / Delete buttons), while keeping the full 10-column table for tablet/desktop (`!isMobile`).
3. **`FRONTEND/src/components/documents/AnalyticsDashboard.jsx`:**
   - Header navigator (`< Month Year >`): On `isPhone` (`winWidth < 600`), make the navigator container `width: isPhone ? '100%' : 'auto'` with `justifyContent: 'space-between'` so it sits cleanly below the Analytics title on narrow phones.
   - `ChartCard`: Pass/use compact padding on phone (`padding: isPhone ? 14 : 18` or `minWidth: 0`) so charts maximize usable width on `320px–420px` screens.
4. **`FRONTEND/src/App.jsx`:**
   - Offline banner (`lines 3299–3325`): Add `flexWrap: 'wrap'` so the `Reconnect` button wraps cleanly below the message on narrow phones.
   - Control bar action buttons (`lines 3395–3450`): On `isMobile`, ensure `Import` (when shown) and `Export Excel` align cleanly (`justifyContent: 'flex-end'` or `flex: 1` on mobile when paired) without awkward gaps.

## Relevant File Paths
- `FRONTEND/src/components/modals/ImportRecordsModal.jsx`
- `FRONTEND/src/components/documents/ConsumablesTableView.jsx`
- `FRONTEND/src/components/documents/AnalyticsDashboard.jsx`
- `FRONTEND/src/App.jsx`

## Required Implementation
Inspect each file's relevant lines before editing:
1. **`ImportRecordsModal.jsx`:**
   - Make header (`flex: 1, minWidth: 0`, `paddingHorizontal: isMobile ? 14 : 20`), body (`padding: isMobile ? 14 : 20`), Step 2 buttons, uploaded file chips (`width: isMobile ? '100%' : undefined`), preview table (`maxHeight: isMobile ? 200 : 240`), and footer (`paddingHorizontal: isMobile ? 14 : 20`, balanced mobile buttons) fully responsive on `320px–480px` phones.
2. **`ConsumablesTableView.jsx`:**
   - Adjust outer padding (`isMobile ? 12 : 16`) and donut size (`isMobile ? 185 : 220`).
   - Pass `isMobile` into `ConsumablesRecordTable` and render a clean mobile card layout when `isMobile` is true, preserving all fields (Item #, Date, Particulars, Stock status pill, Supplier, OR/SI #, Qty + Unit, Unit Cost, Amount) and actions (View, Admin Edit, Admin Delete) and empty state. Keep the desktop table unchanged when `!isMobile`.
3. **`AnalyticsDashboard.jsx`:**
   - Make the header `< Month Year >` navigator full-width (`justifyContent: 'space-between'`) on `isPhone` (`winWidth < 600`), and ensure `ChartCard` uses slightly tighter horizontal padding on `isPhone` so charts have ample room on small screens.
4. **`App.jsx`:**
   - Add `flexWrap: 'wrap'` to the offline banner and keep mobile control bar buttons (`Import` / `Export Excel`) cleanly aligned on small screens.

## Explicit Restrictions
- Do NOT perform unrelated refactoring or touch backend files.
- Preserve all existing desktop layouts, Chart.js configurations, Export Excel, Import, and CRUD functionality.
- Use React Native primitives (`View`, `Text`, `TouchableOpacity`, `ScrollView`) matching the repo's patterns.

## Acceptance Criteria
- All new features (Import modal, Consumables Donut + Record List, Daily/Weekly/Monthly cross-month charts, and top control bar) render cleanly with zero horizontal page overflow on mobile (`320px–480px`).
- `npm run build` in `FRONTEND/` succeeds with 0 errors.

## Required Tests
- Run `npm run build` in `FRONTEND/` and confirm exit code 0.
