import assert from"node:assert/strict";import{describe,it}from"node:test";import{createMobileCanonicalSnapshot}from"../src/sync/adapters";
describe("budget and goal snapshot dependencies",()=>{it("requires accounts and categories for budgets",async()=>{const db={getAllAsync:async()=>[]}as never;await assert.rejects(createMobileCanonicalSnapshot(db,"device",["budgets"]),/include accounts/);});});
