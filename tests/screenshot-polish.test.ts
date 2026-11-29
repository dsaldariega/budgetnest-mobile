import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("recurring frequency choices stay on one line on narrow screens", () => {
  const source = readFileSync("app/recurring.tsx", "utf8");
  assert.ok(source.includes('numberOfLines={1} style={{color:frequency===v?"#fff":p.text,fontWeight:"700",fontSize:12}}'));
  assert.match(source, /v === "weekly" \? "Week" : v === "monthly" \? "Month" : "Year"/);
});

test("activity log filter chips use shared sizing and avoid clipped text", () => {
  const source = readFileSync("app/activity-log.tsx", "utf8");
  assert.match(source, /filterRow: \{ flexDirection: "row", alignItems: "center", gap: spacing\.sm, paddingRight: spacing\.lg, paddingVertical: spacing\.xs \}/);
  assert.match(source, /chip: \{[^}]*minHeight: controlSize\.chipHeight/);
  assert.match(source, /lineHeight: lineHeight\.chip/);
  const chipGroup = readFileSync("src/components/ui/chip-group.tsx", "utf8");
  assert.match(chipGroup, /minHeight: controlSize\.chipHeight/);
  assert.match(source, /<Text numberOfLines=\{1\} allowFontScaling=\{false\} style=\{\{[^}]*lineHeight: lineHeight\.chip/);
});

test("transactions tab uses clear naming and shared search/filter spacing", () => {
  const source = readFileSync("app/(tabs)/transactions.tsx", "utf8");
  const tabs = readFileSync("app/(tabs)/_layout.tsx", "utf8");
  assert.match(source, /}>Transactions<\/Text>/);
  assert.match(source, /placeholder="Search transactions"/);
  assert.match(source, /searchBox:\{[^}]*marginBottom:spacing\.md/);
  assert.match(source, /filtersToggle:\{[^}]*marginBottom:spacing\.md/);
  assert.match(tabs, /title: "Transactions"[\s\S]*tabBarLabel: \(\{ focused \}\) => <TabLabel label="Transactions"/);
});

test("main screens share the global page spacing tokens", () => {
  const paths = [
    "app/(tabs)/accounts.tsx",
    "app/(tabs)/index.tsx",
    "app/(tabs)/more.tsx",
    "app/(tabs)/transactions.tsx",
    "app/activity-log.tsx",
    "app/budgets.tsx",
    "app/goals.tsx",
    "app/loans.tsx",
    "app/subscriptions.tsx",
    "app/recurring.tsx",
    "app/reports.tsx",
    "app/settings.tsx",
    "app/privacy.tsx",
    "app/about.tsx",
  ];
  for (const path of paths) {
    const screen = readFileSync(path, "utf8");
    assert.match(screen, /spacing\.page/, path + " should use shared page spacing");
  }
});
