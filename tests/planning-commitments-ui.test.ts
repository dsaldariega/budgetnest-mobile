import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const screens = [
  "app/budgets.tsx",
  "app/goals.tsx",
  "app/loans.tsx",
  "app/subscriptions.tsx",
  "app/recurring.tsx",
];

for (const path of screens) {
  test(`${path} keeps modal forms keyboard-aware and touch-friendly`, () => {
    const source = readFileSync(path, "utf8");
    const modalCount = (source.match(/<Modal\b/g) ?? []).length;
    const wrapperCount = (source.match(/<KeyboardAvoidingView\b/g) ?? []).length;
    const closeCount = (source.match(/<\/KeyboardAvoidingView>/g) ?? []).length;
    assert.ok(modalCount > 0);
    assert.equal(wrapperCount, modalCount);
    assert.equal(closeCount, modalCount);
    assert.match(source, /behavior={Platform\.OS === "ios" \? "padding" : "height"}/);
    assert.match(source, /primary:\s*\{\s*minHeight:\s*48/);
  });
}

test("date-driven planning screens use local calendar dates instead of UTC slicing", () => {
  for (const path of ["app/loans.tsx", "app/subscriptions.tsx", "app/recurring.tsx"]) {
    const source = readFileSync(path, "utf8");
    assert.match(source, /todayLocalDate/);
    assert.doesNotMatch(source, /new Date\(\)\.toISOString\(\)\.slice\(0, 10\)/);
  }
});


test("Mobile theme matches the BudgetNest sage palette and shared spacing contract", () => {
  const colors = readFileSync("src/theme/colors.ts", "utf8");
  const tokens = readFileSync("src/theme/tokens.ts", "utf8");
  assert.match(colors, /primary: "#355C4A"/);
  assert.match(colors, /primary: "#A8C6AE"/);
  assert.match(colors, /background: "#F8F6EF"/);
  assert.match(colors, /background: "#15221B"/);
  assert.match(colors, /light:[\s\S]*onPrimary: "#FFFFFF"/);
  assert.match(colors, /dark:[\s\S]*onPrimary: "#15221B"/);
  assert.match(tokens, /page: 20/);
  assert.match(tokens, /section: 16/);
  assert.match(tokens, /card: 16/);
});

test("Goals is a dedicated root screen reachable from More without becoming a bottom tab", () => {
  const tabs = readFileSync("app/(tabs)/_layout.tsx", "utf8");
  const more = readFileSync("app/(tabs)/more.tsx", "utf8");
  const goals = readFileSync("app/goals.tsx", "utf8");
  assert.doesNotMatch(tabs, /name="goals"/);
  assert.match(more, /label: "Goals"[^\n]*route: "\/goals"/);
  assert.match(goals, /Goals/);
  assert.match(goals, /Create a goal/);
});

test("mobile branding and launcher assets use the shared BudgetNest sage wallet mark", () => {
  const brand = readFileSync("src/components/ui/budgetnest-brand.tsx", "utf8");
  const config = JSON.parse(readFileSync("app.json", "utf8"));
  assert.match(brand, /budgetnest-logo\.png/);
  assert.match(brand, /accessibilityLabel="BudgetNest logo"/);
  assert.equal(config.expo.icon, "./assets/budgetnest-logo.png");
  assert.equal(config.expo.android.adaptiveIcon.backgroundColor, "#355C4A");
  const splash = config.expo.plugins.find((plugin: unknown) => Array.isArray(plugin) && plugin[0] === "expo-splash-screen");
  assert.equal(splash[1].backgroundColor, "#F8F6EF");
});

test("mobile custom budgets require a bounded date range", () => {
  const budgets = readFileSync("app/budgets.tsx", "utf8");
  assert.match(budgets, /"weekly","monthly","yearly","custom"/);
  assert.match(budgets, /period === "custom" \? endDate : null/);
  assert.match(budgets, /Choose an end date on or after the start date/);
  const loans = readFileSync("app/loans.tsx", "utf8");
  assert.match(loans, /Reducing balance/);
  assert.match(loans, /Flat rate/);
  assert.match(loans, /Estimated payment allocation/);
  assert.match(loans, /amountMinor: toMinorUnits\(Number\(paymentAmount\)\)/);
  const recurring = readFileSync("app/recurring.tsx", "utf8");
  assert.match(recurring, /"daily","weekly","monthly","yearly"/);
  assert.match(recurring, /f==="daily"\?"day"/);
});