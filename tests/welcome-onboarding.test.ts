import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const welcome = readFileSync("app/welcome.tsx", "utf8");
const entry = readFileSync("app/index.tsx", "utf8");

test("mobile welcome mirrors the three BudgetNest web onboarding messages", () => {
  assert.match(welcome, /Welcome to BudgetNest/);
  assert.match(welcome, /A calmer place for your money\./);
  assert.match(welcome, /Take control of your finances/);
  assert.match(welcome, /See where your money is going\./);
  assert.match(welcome, /Your money, your device/);
  assert.match(welcome, /Start with your local workspace\./);
});

test("welcome explains optional Google Drive backup without requiring sign-in", () => {
  assert.match(welcome, /No account or online service is required/);
  assert.match(welcome, /optionally back up or restore your data through Google Drive/);
  assert.doesNotMatch(welcome, /Sign In|Create Account/);
});

test("welcome has skip, back, next, progress, and continue navigation", () => {
  assert.match(welcome, />Skip</);
  assert.match(welcome, />Back</);
  assert.match(welcome, />Next</);
  assert.match(welcome, /Onboarding slide/);
  assert.match(welcome, />Continue to BudgetNest</);
});

test("fresh app entry opens the welcome screen", () => {
  assert.match(entry, /Redirect href="\/welcome"/);
});
