# BudgetNest Mobile — System UI Audit

Audit target: `dev` branch, commit `56d9bcd583faf359352edfd607b6df5e0bb0cfd5`
Scope: every Expo Router screen, shared UI primitive, navigation layout, and the existing UI-focused checks.

## Screen inventory

| Area | Routes / components | Review |
|---|---|---|
| Entry and onboarding | `app/index.tsx`, `app/welcome.tsx` | Entry/redirect and welcome presentation; onboarding is intentionally more expressive than data cards |
| Main navigation | `app/(tabs)/_layout.tsx`, `app/(tabs)/more.tsx` | Four primary destinations; More groups root-level features |
| Dashboard | `app/(tabs)/index.tsx` | Hero cash-flow card, budget summaries, recent activity, empty states |
| Accounts | `app/(tabs)/accounts.tsx` | Summary cards, account cards, archived state, account editor |
| Transactions | `app/(tabs)/transactions.tsx` | Search, filters, transaction rows/cards, quick actions, details and editor |
| Budgets | `app/budgets.tsx` | Budget cards, progress, overflow actions, setup form |
| Goals | `app/goals.tsx` | Goal cards, progress, contribution action, history and forms |
| Loans | `app/loans.tsx` | Loan cards, status, repayment actions, details and payment history |
| Subscriptions | `app/subscriptions.tsx` | Subscription cards, status, billing details, payment history |
| Recurring | `app/recurring.tsx` | Schedule cards, status, generation action and editor |
| Reports | `app/reports.tsx` | Currency-separated summaries, period selector and progress visuals |
| Activity | `app/activity-log.tsx` | Search, filter chips, summary metrics and audit entries |
| Settings | `app/settings.tsx` | Preference, backup, restore, data tools and confirmation sheets |
| Help and privacy | `app/about.tsx`, `app/privacy.tsx` | Informational cards, FAQs, notices and navigation links |

## Shared component review

Reviewed shared card and interaction primitives: `AppCard`, `CardAction`, `CardOverflowMenu`, `IconButton`, `Button`, `BottomSheet`, `AppDialog`, `EmptyState`, `PageHeader`, `SectionHeader`, `ChipGroup`, `SelectField`, `DateField`, and `TextField`.

The overflow interaction itself is centralized: `CardOverflowMenu` delegates its trigger to the shared `IconButton` and its actions to the shared `BottomSheet`. The observed differences were primarily caused by each screen's parent card-header layout, not separate menu implementations.

## Findings

### Correct / intentionally distinct

- Main navigation remains Home, Accounts, Transactions, and More. Goals and Budgets remain root routes, not bottom tabs.
- The shared spacing, radius, typography, control-size, and motion tokens are present.
- Light/dark colors are supplied through the theme palette on the reviewed data screens.
- Dashboard hero and cash-flow cards are intentionally more prominent than ordinary list cards.
- Summary/metric cards, progress cards, transaction rows, and informational/privacy cards have different content purposes; they should share design tokens without being forced into identical layouts.
- Empty states use the shared `EmptyState` component in most primary screens; a few screens have contextual custom empty states where extra controls or guidance are needed.

### Inconsistencies corrected in this pass

- Goals contribution action used a neutral surface and border, making it visually heavier than a secondary card action. It now uses the theme's soft primary tint while retaining a 44px touch target.
- Goals card header used top alignment, unlike the centered headers used on other cards.
- Budget, loan, and subscription card headers now use a dedicated consistent header style with centered alignment, shared spacing, and a 44px minimum action-row height.
- Recurring and account card headers now reserve the same 44px minimum action-row height and shared spacing.
- Transaction cards used hard-coded 14px padding and 16px radius instead of the shared card tokens; list spacing was also hard-coded. They now use the shared card geometry and spacing tokens.
- Activity-log cards used a tighter radius, padding, and list gap than the standard card contract. They now use shared card geometry and card-gap tokens.
- Test discovery previously only scanned the top level of `tests/`; it now recursively discovers supported test files, validates the test runner exists, and reports the files it is running.

## Remaining recommendations (not silently changed)

1. Keep one shared card-header contract as the next component-level refactor if further screens introduce new header variants. Current layouts have been normalized through shared tokens and matching dimensions without forcing semantically different cards into one component.
2. The future unified transaction composer should replace separate contribution/payment entry points only after repository behavior, edit/delete semantics, linked history, and account-balance effects are tested. This UI pass deliberately does not alter accounting or SQLite schema.
3. Verify real rendering on a narrow Android device, iPhone-sized viewport, landscape, and tablet. Source-level review cannot validate clipping, keyboard movement, native sheet presentation, or platform-specific menu positioning.
4. Review screen-reader focus order and dynamic text scaling during device QA, particularly dense transaction filters and long account/category labels.

## Validation

- Added automated source-level regression coverage for the audited screen inventory, shared overflow-menu implementation, and the card/action spacing contract.
- `npm run check` remains the single full local quality gate: TypeScript, all discovered tests, Android Expo export, and Expo Doctor.
- CI continues to run `npm ci` followed by `npm run check`.
- A successful CI run and physical-device visual verification must be confirmed separately; source changes alone are not evidence that those checks passed.
