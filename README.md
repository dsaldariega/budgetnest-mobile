# BudgetNest Mobile

The mobile-first BudgetNest application, built with Expo, React Native, and TypeScript.

## Git workflow
- `main` is production and contains only tested, approved releases.
- `dev` is the active development and integration branch.
- Each completed phase is represented by exactly one commit on `dev`.
- Test and review a phase before merging `dev` into `main`.

## Tech foundation
- Expo SDK 58 + Expo Router.
- React Native 0.88 + React 19.3 + TypeScript.
- Local-first SQLite database and framework-independent financial domain logic.
- Touch-first screens with a shared BudgetNest visual language.

## Run locally
Requires Node.js 22.13 or newer for Expo SDK 58.

```bash
npm install
npx expo install --fix
npm run check
npm run doctor
npx expo start
```

## Android preview build
After configuring EAS with your own Expo account:

```bash
eas build --profile preview --platform android
```

See [Release readiness and device testing](docs/release-readiness.md) before creating a production build.

## Loan accounting

Loans have a descriptive name and a separate category:
- Personal / Cash and Other: principal is assumed received and increases the selected account.
- Car / Auto and Housing / Mortgage: financing is assumed paid directly to the seller, so creating the loan does not change the selected account.
- Repayments ask for principal and interest separately. Their sum is deducted from the linked account; principal reduces the outstanding loan, while interest is the borrowing cost.

See [Loan cash-flow and repayment rules](docs/architecture/financial-accounting-policy.md).

## Quality checks

Run the complete quality gate before committing:

```bash
npm run check
```

On Windows PowerShell, use `npm.cmd run check` if script execution policy blocks npm.ps1. The check runs TypeScript, all tests, an Android Expo export, and Expo Doctor. GitHub Actions runs the same command on pushes and pull requests to `dev` and `main`.

## Project direction
- Core features work offline without mandatory sign-in.
- SQLite is the mobile source of truth.
- Google sign-in and Drive backup will be optional capabilities.
- Backups use a versioned portable format, not a raw SQLite database file.
- Existing BudgetNest web behavior and visual design are references; mobile gets touch-first layouts.

See [Project structure](docs/PROJECT_STRUCTURE.md) and [Architecture decisions](docs/architecture/README.md).

## Cross-platform synchronization direction

The approved target keeps SQLite as the mobile source of truth and uses IndexedDB on web. Google Drive is optional user-owned storage for encrypted snapshots and synchronization batches, not a database. Automatic sync will be available with a manual Sync action. Recovery will support both a user-created passphrase and an optional downloadable recovery-key file.

The current mobile Google Drive backup is **not end-to-end encrypted**. The encryption, recovery, and synchronization design is documented but not yet implemented. Do not treat the existing cloud backup as a confidential encrypted backup.

See [Cross-platform data, encryption, and synchronization](docs/architecture/cross-platform-sync.md).
