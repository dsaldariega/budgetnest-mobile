import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("recurring frequency choices stay on one line on narrow screens", () => {
  const source = readFileSync("app/recurring.tsx", "utf8");
  assert.ok(source.includes('numberOfLines={1} style={{color:frequency===v?"#fff":p.text,fontWeight:"700",fontSize:12}}'));
  assert.match(source, /v === "weekly" \? "Week" : v === "monthly" \? "Month" : "Year"/);
});

test("activity log filter chips retain their width and trailing scroll space", () => {
  const source = readFileSync("app/activity-log.tsx", "utf8");
  assert.match(source, /filterRow: \{ flexDirection: "row", gap: spacing\.sm, paddingRight: spacing\.lg \}/);
  assert.match(source, /chip: \{[^}]*flexShrink: 0/);
});


test("transactions tab uses clear naming and shared search/filter spacing", () => {
  const source = readFileSync("app/(tabs)/transactions.tsx", "utf8");
  const tabs = readFileSync("app/(tabs)/_layout.tsx", "utf8");
  assert.match(source, /}>Transactions<\\/Text>/);
  assert.match(source, /placeholder="Search transactions"/);
  assert.match(source, /searchBox:\\{[^}]*marginBottom:spacing\\.md/);
  assert.match(source, /filtersToggle:\\{[^}]*marginBottom:spacing\\.md/);
  assert.match(tabs, /title: "Transactions"[\\s\\S]*tabBarLabel: \\(\\{ focused \\}\\) => <TabLabel label="Transactions"/);
});
