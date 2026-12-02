import test from "node:test";
import assert from "node:assert/strict";
import { restoreCompleteMobileCanonicalSnapshot } from "../src/sync/complete-import";

test("portable restore rejects a partial snapshot before touching SQLite", async () => {
  let touched = false;
  const db = new Proxy({}, { get() { touched = true; return () => { throw new Error("database should not be touched"); }; } });
  const stamp = "2026-12-02T00:00:00.000Z";
  await assert.rejects(
    restoreCompleteMobileCanonicalSnapshot(db as never, {
      format: "budgetnest.sync-snapshot",
      protocolVersion: 1,
      schemaVersion: 1,
      exportedAt: stamp,
      deviceId: "test-device",
      collections: { accounts: [] },
    }),
    /snapshot is incomplete/,
  );
  assert.equal(touched, false);
});
