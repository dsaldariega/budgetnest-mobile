import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(path, "utf8");

const auditedScreens = [
  "app/index.tsx",
  "app/welcome.tsx",
  "app/(tabs)/_layout.tsx",
  "app/(tabs)/index.tsx",
  "app/(tabs)/accounts.tsx",
  "app/(tabs)/transactions.tsx",
  "app/(tabs)/more.tsx",
  "app/budgets.tsx",
  "app/goals.tsx",
  "app/loans.tsx",
  "app/subscriptions.tsx",
  "app/recurring.tsx",
  "app/reports.tsx",
  "app/activity-log.tsx",
  "app/settings.tsx",
  "app/about.tsx",
  "app/privacy.tsx",
];

test("every routed screen included in the system UI audit exists", () => {
  for (const path of auditedScreens) assert.ok(existsSync(path), path + " must exist");
});

test("financial cards use the shared overflow menu instead of local menu implementations", () => {
  const cardScreens = [
    "app/(tabs)/accounts.tsx",
    "app/(tabs)/transactions.tsx",
    "app/budgets.tsx",
    "app/goals.tsx",
    "app/loans.tsx",
    "app/subscriptions.tsx",
    "app/recurring.tsx",
  ];
  for (const path of cardScreens) {
    const source = read(path);
    assert.match(source, /import \{ CardOverflowMenu \} from "@\/components\/ui\/card-overflow-menu"/, path);
    assert.match(source, /<CardOverflowMenu\b/, path);
  }

  const menu = read("src/components/ui/card-overflow-menu.tsx");
  assert.match(menu, /<IconButton\b/);
  assert.match(menu, /<BottomSheet\b/);
  assert.match(menu, /variant="ghost"/);
});

test("card headers reserve consistent space for the shared 44px overflow action", () => {
  const expectations: Array<[string, RegExp]> = [
    ["app/goals.tsx", /cardHeader: \{[^}]*alignItems: "center"[^}]*minHeight: 44/],
    ["app/budgets.tsx", /cardHeader:\{[^}]*alignItems:"center"[^}]*minHeight:controlSize\.iconButton/],
    ["app/loans.tsx", /cardHeader:\{[^}]*alignItems:"center"[^}]*minHeight:controlSize\.iconButton/],
    ["app/subscriptions.tsx", /cardHeader:\{[^}]*alignItems:"center"[^}]*minHeight:controlSize\.iconButton/],
    ["app/recurring.tsx", /cardTop:\{[^}]*alignItems:"center"[^}]*minHeight:controlSize\.iconButton/],
    ["app/(tabs)/accounts.tsx", /accountTop: \{[^}]*minHeight: controlSize\.iconButton/],
    ["app/(tabs)/transactions.tsx", /itemRow:\{[^}]*minHeight:controlSize\.iconButton/],
  ];
  for (const [path, pattern] of expectations) assert.match(read(path), pattern, path);
});

test("goal contribution remains a secondary tonal action with an accessible touch target", () => {
  const goals = read("app/goals.tsx");
  assert.match(goals, /backgroundColor: p\.primarySoft/);
  assert.match(goals, /contributeButton: \{ minHeight: 44/);
});

test("transaction and activity cards use shared card geometry and list spacing", () => {
  const transactions = read("app/(tabs)/transactions.tsx");
  const activity = read("app/activity-log.tsx");
  assert.match(transactions, /card:\{borderWidth:1,borderRadius:radius\.card,padding:spacing\.card\}/);
  assert.match(transactions, /list:\{gap:spacing\.cardGap/);
  assert.match(activity, /activityCard: \{[^}]*borderRadius: radius\.card, padding: spacing\.card/);
  assert.match(activity, /list: \{ gap: spacing\.cardGap/);
});

test("audit documentation covers all major routes and records runtime verification limits", () => {
  const audit = read("docs/ui-system-audit.md");
  for (const label of ["Dashboard", "Accounts", "Transactions", "Budgets", "Goals", "Loans", "Subscriptions", "Recurring", "Reports", "Activity", "Settings", "Help and privacy"]) {
    assert.ok(audit.includes(label), "Audit must include " + label);
  }
  assert.match(audit, /physical-device visual verification/);
});
