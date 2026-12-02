# Phase 8.2 — Snapshot adapter boundary (mobile)

The mobile adapter exports accounts and categories from SQLite into canonical snapshot v1. It preserves IDs, timestamps, tombstones, archive/system flags, currency and integer minor-unit balances. The mobile `credit_card` account type is normalized to canonical `credit`.

This phase deliberately does not export transactions, budgets, goals, contributions, loans, subscriptions, payments, activity logs, or settings. Their current web/mobile models are not losslessly equivalent. Unsupported collections are omitted, never represented as empty arrays.

The adapter is read-only. It does not apply remote snapshots, resolve conflicts, or enable Drive sync. Import and merge behavior remains gated on model normalization and conflict policy.
