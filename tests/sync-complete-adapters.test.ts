import assert from "node:assert/strict";
import { describe,it } from "node:test";
import { mobileCanonicalUpdatedAt } from "../src/sync/complete-adapters";
describe("complete snapshot timestamp compatibility",()=>{it("preserves updated_at when present",()=>{assert.equal(mobileCanonicalUpdatedAt({created_at:"2026-01-01T00:00:00Z",updated_at:"2026-01-02T00:00:00Z"}),"2026-01-02T00:00:00Z");});it("uses created_at only for legacy rows without updated_at",()=>{assert.equal(mobileCanonicalUpdatedAt({created_at:"2026-01-01T00:00:00Z"}),"2026-01-01T00:00:00Z");});});
