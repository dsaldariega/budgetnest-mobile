import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const dashboard = readFileSync("app/(tabs)/index.tsx", "utf8");
const transactions = readFileSync("app/(tabs)/transactions.tsx", "utf8");
const accounts = readFileSync("app/(tabs)/accounts.tsx", "utf8");
const budgets = readFileSync("app/budgets.tsx", "utf8");
const reports = readFileSync("app/reports.tsx", "utf8");

test("home combines total balance and selected-month cash flow in one hero", () => {
  assert.match(dashboard, /TOTAL BALANCE/);
  assert.match(dashboard, /THIS MONTH/);
  assert.match(dashboard, /cashFlowCurrency/);
  assert.match(dashboard, /monthBounds\(selectedMonth\)/);
  assert.match(dashboard, /balanceMinor: activeAccounts\.filter\(account => account\.currencyCode/);
});

test("home has one prominent Log Expense action that opens expense mode directly", () => {
  assert.match(dashboard, /Log Expense/);
  assert.match(dashboard, /transactions\?quick=expense/);
  assert.doesNotMatch(dashboard, /Quick Access|Upcoming Bills|Loan Obligations/);
  assert.doesNotMatch(dashboard, /label="Income"|label="Transfer"/);
  assert.match(transactions, /if \(quick === "income" \|\| quick === "expense" \|\| quick === "transfer"\)/);
  assert.match(transactions, /void openNew\(quick\)/);
});

test("home previews budgets, savings goals, upcoming subscriptions, and recent activity", () => {
  assert.match(dashboard, /SectionHeader title="Budgets" actionLabel="See all"/);
  assert.match(dashboard, /SectionHeader title="Savings Goals" actionLabel="See all"/);
  assert.match(dashboard, /SectionHeader title="Upcoming Subscriptions" actionLabel="See all"/);
  assert.match(dashboard, /SectionHeader title="Recent Activity" actionLabel="See all"/);
  assert.match(dashboard, /createGoalRepository\(db\)\.list\(\)/);
  assert.match(dashboard, /createSubscriptionRepository\(db\)\.list\(\)/);
  assert.doesNotMatch(dashboard, /SectionHeader title="Cash flow"/);
});

test("empty states use the shared component across home, accounts, budgets, and reports", () => {
  for (const source of [dashboard, accounts, budgets, reports]) {
    assert.match(source, /import \{ EmptyState \} from "@\/components\/EmptyState"/);
    assert.match(source, /<EmptyState/);
  }
  assert.match(reports, /transactions\?quick=expense/);
});


test("dashboard cash flow treats income as inflow, expenses as outflow, and excludes transfers", () => {
  assert.match(dashboard, /t\.type = 'income' THEN t\.amount_minor/);
  assert.match(dashboard, /t\.type = 'expense' THEN t\.amount_minor/);
  assert.match(dashboard, /t\.type IN \('income', 'expense'\)/);
  assert.match(dashboard, /item\.incomeMinor - item\.expenseMinor/);
  assert.doesNotMatch(dashboard, /t\.type = 'transfer' THEN t\.amount_minor/);
});


test("loan categories define whether loan creation generates a cash inflow", () => {
  const loanRepository = readFileSync("src/database/repositories/loan-repository.ts", "utf8");
  assert.match(loanRepository, /personal_cash.*createsCashInflow: true/);
  assert.match(loanRepository, /car_auto.*createsCashInflow: false/);
  assert.match(loanRepository, /housing_mortgage.*createsCashInflow: false/);
  assert.match(loanRepository, /other.*createsCashInflow: true/);
  assert.match(loanRepository, /if \(LOAN_CATEGORIES\.find\(item => item\.value === category\)\?\.createsCashInflow\)/);
});


test("dashboard uses the shared BudgetNest brand component", () => {
  assert.match(dashboard, /BudgetNestBrand color=\{p\.text\}/);
  assert.match(dashboard, /Savings Goals/);
  assert.match(dashboard, /Upcoming Subscriptions/);
});