# Cross-Platform Data, Encryption, and Synchronization

## Approved product direction
BudgetNest is local-first on both platforms:
- Mobile: SQLite.
- Web: IndexedDB through Dexie.
- No mandatory BudgetNest account and no BudgetNest-hosted financial database.
- Optional Google Drive connection for user-owned encrypted backup and synchronization.
- Automatic sync when connected and online, with a manual Sync action.
- Recovery supports both a user-created passphrase and an optional downloadable recovery-key file.

## Shared domain contract
Both apps must use the same framework-independent financial domain logic and versioned data contract. The shared package owns money arithmetic, balances, transfers, budgets, goals, loans, subscriptions, recurring dates, reporting aggregation, validation, and canonical serialization.

The domain package must not import Expo, React Native, Next.js, MUI, SQLite, Dexie, or platform APIs. Persistence and device capabilities are adapters.

Use UUIDs, integer minor units, explicit currency, UTC event timestamps, local calendar dates where period semantics require them, and explicit schema versions. Financial mutations and sync outbox entries must be committed atomically.

## Encryption and recovery
- Generate a random 256-bit data-encryption key (DEK).
- Encrypt snapshots and change batches with AES-256-GCM, unique nonce per encryption operation, and authenticated envelope metadata.
- Wrap the DEK with a passphrase-derived key (PBKDF2-HMAC-SHA256, unique salt, benchmarked work factor).
- Also wrap the DEK with a separate random 256-bit recovery secret.
- Export the recovery secret in a downloadable recovery file. Do not automatically upload it to Drive.
- The passphrase and recovery file independently unlock the same DEK.
- Never upload/log plaintext financial data, passphrases, raw DEKs, recovery secrets, or OAuth tokens.
- Keep unlocked key material in memory where possible and use platform secure storage for protected local key material.
- Losing every recovery method and every unlocked device means encrypted data cannot be recovered.

Cryptographic implementation requires vetted libraries, nonce uniqueness tests, authentication failure tests, key rotation tests, and security review. Do not ship custom cryptography.

## Google Drive
Use the narrow Drive app-data scope. Drive stores encrypted immutable change batches and encrypted snapshots; it is not a database. Use rebuildable indexes rather than relying on one mutable manifest. Handle OAuth expiry/revocation, quota limits, pagination, duplicate uploads, concurrent uploads, partial transfers, and retry.

Disconnecting Drive never deletes local data. Manual encrypted export/import remains available.

## Synchronization
Each operation includes protocol/schema version, operation ID, device ID, device sequence, entity type/ID, operation type, base version, changed fields or validated domain command, and UTC creation timestamp.

- Independent records merge automatically.
- Non-overlapping field changes merge only after domain validation.
- Same-field financial conflicts are preserved for user review.
- Deletes create tombstones.
- Edit-vs-delete conflicts require review.
- Retries are idempotent by operation ID.
- Posted financial history is corrected by reversal/adjustment rather than silently rewritten.
- No unqualified last-write-wins for financial amounts, balances, dates, or payment allocations.

## Current implementation warning
The existing mobile Google Drive feature is backup/restore transport, not the approved encrypted synchronization design. Its current versioned JSON backup is not end-to-end encrypted. Its checksum/integrity validation detects accidental corruption but does not provide confidentiality or cryptographic authenticity. Do not describe it as encrypted or rely on it as a protected cloud backup until encryption/recovery is implemented and verified.

## Delivery order
1. Complete repository/data audit.
2. Define shared domain and cross-platform contract.
3. Migrate web to local IndexedDB and align local schemas/workflows.
4. Standardize portable backup/restore.
5. Implement encryption and both recovery methods.
6. Add Google OAuth and Drive transport.
7. Add append-only journal, automatic/manual sync, and conflict resolution.
8. Complete offline, security, recovery, and cross-platform regression testing.
