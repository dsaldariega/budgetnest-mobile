import assert from "node:assert/strict";
import { describe,it } from "node:test";
import { mobileCanonicalUpdatedAt } from "../src/sync/complete-adapters";
describe("complete snapshot timestamp compatibility",()=>{it("preserves updated_at when present",()=>{assert.equal(mobileCanonicalUpdatedAt({created_at:"2026-01-01T00:00:00Z",updated_at:"2026-01-02T00:00:00Z"}),"2026-01-02T00:00:00Z");});it("uses created_at only for legacy rows without updated_at",()=>{assert.equal(mobileCanonicalUpdatedAt({created_at:"2026-01-01T00:00:00Z"}),"2026-01-01T00:00:00Z");});});

describe("Google Drive portable backup contract",()=>{it("uses the shared Web/Mobile portable filename",async()=>{const {PORTABLE_BACKUP_FILENAME,LEGACY_BACKUP_FILENAME}=await import("../src/services/google/google-drive-backup-contract");assert.equal(PORTABLE_BACKUP_FILENAME,"budgetnest-portable-v1.json");assert.equal(LEGACY_BACKUP_FILENAME,"budgetnest-backup.json");});});
