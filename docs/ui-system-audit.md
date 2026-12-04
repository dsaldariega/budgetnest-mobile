# BudgetNest Mobile — System UI Audit

Audit target: `dev` branch, current working changes based on `d324c9d74f49afad5c5f7f1f4041d73c0df34293`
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
- The mobile light palette follows the web sage/earthy direction: Deep Forest `#355C4A`, Sage `#789B82`, Light Sage `#DCE8DC`, Soft Cream `#F8F6EF`, Warm Beige `#EDE5D8`, and Stone Gray `#D6D8D2`.
- The same wallet mark and wordmark are used on the launcher icon, Android adaptive icon, splash, welcome screen, More screen, and dashboard.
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
- The mobile theme and launcher branding were aligned with the web app's sage-green palette and shared wallet mark.
- The dashboard now uses the shared brand component rather than a separate text-only logo.
- Budgets now expose custom date ranges, with a required end date validated against the start date.
- Loan setup now supports both flat-rate and reducing-balance calculations. Repayment entry accepts a total payment and previews the interest-first allocation, matching the web workflow.
- Savings goals now retain active, paused, completed, and archived states separately, and support an initial saved balance without creating a synthetic transaction.
- Daily recurring schedules are now supported through a dedicated frequency-unit column while preserving the legacy SQLite frequency field for older readers.

## Remaining recommendations

1. Verify real rendering on a narrow Android device, iPhone-sized viewport, landscape, and tablet. Source-level review cannot validate clipping, keyboard movement, native sheet presentation, or platform-specific menu positioning.
2. Review screen-reader focus order and dynamic text scaling during device QA, particularly dense transaction filters and long account/category labels.
3. Complete a real web-export to mobile-restore and mobile-export to web-restore round trip with representative multi-currency accounts, goals, recurring schedules, and loan payment histories before treating cross-platform backup parity as fully signed off.

## Validation

- Added automated source-level regression coverage for the audited screen inventory, shared overflow-menu implementation, and the card/action spacing contract.
- `npm run check` remains the single full local quality gate: TypeScript, all discovered tests, Android Expo export, and Expo Doctor.
- CI continues to run `npm ci` followed by `npm run check`.
- A successful CI run and physical-device visual verification must be confirmed separately; source changes alone are not evidence that those checks passed.