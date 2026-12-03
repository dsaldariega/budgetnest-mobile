# Phase 22.6 — Mobile portable Google Drive backup

## Goal

Make Mobile Google Drive backup compatible with the shared portable JSON file introduced by BudgetNest Web, while keeping the mobile app local-first.

## Behavior

- Google Sign-In remains optional and is used only to select/authorize the user's Google account.
- Drive access is requested only when the user chooses a Google Drive backup or restore action.
- Manual backup exports the complete 13-collection canonical snapshot.
- Mobile uploads to the shared `budgetnest-portable-v1.json` file in Drive `appDataFolder`, matching Web.
- Restore checks the shared portable file first.
- If no portable file exists, restore falls back to the previous mobile-only `budgetnest-backup.json` file.
- Existing Phone Storage restore continues to accept both canonical portable snapshots and legacy mobile backups.
- Restore remains an explicit replacement of the current local SQLite data after validation and confirmation.

## Out of scope

- Firebase Authentication or Firebase database products
- BudgetNest backend or hosted financial data
- Live synchronization or automatic conflict resolution
- Scheduled/background backup
- Encryption and recovery-key flows

## Privacy and compatibility

Drive contains a plain JSON backup for now. Anyone with access to the backup data can read its contents. Encryption is deferred to the final security-hardening phase. Google Drive is storage for a manually refreshed backup, not the live database.
