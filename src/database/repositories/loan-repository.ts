import type { SQLiteDatabase } from "expo-sqlite";
import { calculateLoanSummary, calculateLoanPaymentState, calculateLoanPaymentPreview, type LoanInterestType } from "@/domain/loans";
import { assertPositiveMinorUnits } from "@/domain/money";
import { compareDates } from "@/domain/dates";

export type LoanCategory = "personal_cash" | "car_auto" | "housing_mortgage" | "other";

export const LOAN_CATEGORIES: { value: LoanCategory; label: string; createsCashInflow: boolean }[] = [
  { value: "personal_cash", label: "Personal / Cash", createsCashInflow: true },
  { value: "car_auto", label: "Car / Auto", createsCashInflow: false },
  { value: "housing_mortgage", label: "Housing / Mortgage", createsCashInflow: false },
  { value: "other", label: "Other", createsCashInflow: true },
];

export type LoanListItem = {
  id: string; name: string; category: LoanCategory; principalMinor: number; monthlyInterestRateBps: number;
  interestType: LoanInterestType; termMonths: number; startDate: string; dueDate: string;
  status: "active" | "paid" | "paused"; accountId: string | null; accountName: string | null;
  currencyCode: string; notes: string | null; totalInterestMinor: number; totalPayableMinor: number;
  scheduledPaymentMinor: number; paidMinor: number; remainingMinor: number;
};

export type LoanPaymentListItem = {
  id: string; amountMinor: number; interestPaidMinor: number; principalPaidMinor: number;
  paymentDate: string; notes: string | null; createdAt: string;
};

export type CreateLoanInput = {
  id: string; name: string; principalMinor: number; monthlyInterestRateBps: number;
  interestType: LoanInterestType; termMonths: number; startDate: string; dueDate: string;
  accountId: string; category?: LoanCategory; notes?: string | null;
};

export type CreateLoanPaymentInput = {
  id: string; loanId: string; principalPaidMinor?: number; interestPaidMinor?: number;
  amountMinor?: number; allocationMethod?: "automatic" | "manual";
  paymentDate: string; notes?: string | null;
};

export function createLoanRepository(db: SQLiteDatabase) {
  async function getLoanRow(id: string) {
    return db.getFirstAsync<{
      id: string; name: string; category: LoanCategory; principal_minor: number; monthly_interest_rate_bps: number;
      interest_type: LoanInterestType; term_months: number; start_date: string; due_date: string;
      status: "active" | "paid" | "paused"; account_id: string | null; account_name: string | null;
      currency_code: string; notes: string | null;
    }>(
      "SELECT l.*, a.name AS account_name, COALESCE(a.currency_code, 'PHP') AS currency_code " +
      "FROM loans l LEFT JOIN accounts a ON a.id = l.account_id WHERE l.id = ?",
      id,
    );
  }

  async function calculateRemaining(loanId: string) {
    const loan = await getLoanRow(loanId);
    if (!loan) throw new Error("Loan was not found.");
    const terms = {
      principalMinor: loan.principal_minor,
      monthlyRateBps: loan.monthly_interest_rate_bps,
      termMonths: loan.term_months,
      interestType: loan.interest_type,
    };
    const summary = calculateLoanSummary(terms, loan.start_date);
    const payments = await db.getAllAsync<{
      principal_paid_minor: number; interest_paid_minor: number;
      payment_date: string; created_at: string;
    }>(
      "SELECT principal_paid_minor, interest_paid_minor, payment_date, created_at " +
      "FROM loan_payments WHERE loan_id = ? ORDER BY payment_date ASC, created_at ASC",
      loanId,
    );
    const state = calculateLoanPaymentState(
      { ...terms, startDate: loan.start_date },
      payments.map(payment => ({
        principalPaidMinor: payment.principal_paid_minor,
        interestPaidMinor: payment.interest_paid_minor,
        paymentDate: payment.payment_date,
        createdAt: payment.created_at,
      })),
    );
    const paidMinor = payments.reduce((sum, payment) => sum + payment.principal_paid_minor + payment.interest_paid_minor, 0);
    const remainingInterestMinor = loan.interest_type === "flat_rate"
      ? Math.max(0, summary.totalInterestMinor - state.totalInterestPaidMinor)
      : state.accruedInterestMinor;
    return {
      summary, paidMinor,
      remainingPrincipalMinor: state.outstandingPrincipalMinor,
      remainingInterestMinor,
      previousPaymentDate: state.lastPaymentDate,
      paymentState: state,
    };
  }

  async function list(): Promise<LoanListItem[]> {
    const rows = await db.getAllAsync<{
      id: string; name: string; category: LoanCategory; principal_minor: number; monthly_interest_rate_bps: number;
      interest_type: LoanInterestType; term_months: number; start_date: string; due_date: string;
      status: "active" | "paid" | "paused"; account_id: string | null; account_name: string | null;
      currency_code: string; notes: string | null;
    }>(
      "SELECT l.*, a.name AS account_name, COALESCE(a.currency_code, 'PHP') AS currency_code " +
      "FROM loans l LEFT JOIN accounts a ON a.id = l.account_id " +
      "ORDER BY CASE l.status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 ELSE 2 END, l.due_date ASC",
    );
    return Promise.all(rows.map(async row => {
      const summary = calculateLoanSummary({
        principalMinor: row.principal_minor,
        monthlyRateBps: row.monthly_interest_rate_bps,
        termMonths: row.term_months,
        interestType: row.interest_type,
      }, row.start_date);
      const remaining = await calculateRemaining(row.id);
      return {
        id: row.id, name: row.name, category: row.category, principalMinor: row.principal_minor,
        monthlyInterestRateBps: row.monthly_interest_rate_bps, interestType: row.interest_type,
        termMonths: row.term_months, startDate: row.start_date, dueDate: row.due_date,
        status: row.status, accountId: row.account_id, accountName: row.account_name,
        currencyCode: row.currency_code, notes: row.notes, totalInterestMinor: summary.totalInterestMinor,
        totalPayableMinor: summary.totalPayableMinor, scheduledPaymentMinor: summary.scheduledPaymentMinor,
        paidMinor: remaining.paidMinor, remainingMinor: remaining.remainingPrincipalMinor + remaining.remainingInterestMinor,
      };
    }));
  }

  async function listPayments(loanId: string): Promise<LoanPaymentListItem[]> {
    return db.getAllAsync<LoanPaymentListItem>(
      "SELECT id, amount_minor AS amountMinor, interest_paid_minor AS interestPaidMinor, " +
      "principal_paid_minor AS principalPaidMinor, payment_date AS paymentDate, notes, created_at AS createdAt " +
      "FROM loan_payments WHERE loan_id = ? ORDER BY payment_date DESC, created_at DESC",
      loanId,
    );
  }

  return {
    list,
    listPayments,
    async create(input: CreateLoanInput): Promise<void> {
      assertPositiveMinorUnits(input.principalMinor);
      if (!input.name.trim()) throw new Error("Enter a loan name.");
      if (!Number.isSafeInteger(input.monthlyInterestRateBps) || input.monthlyInterestRateBps < 0 || input.monthlyInterestRateBps > 10_000) throw new Error("Enter a monthly interest rate between 0 and 100%.");
      if (!Number.isInteger(input.termMonths) || input.termMonths <= 0) throw new Error("Term must be a positive number of months.");
      compareDates(input.startDate, input.dueDate);
      const category = input.category ?? "personal_cash";
      if (!LOAN_CATEGORIES.some(item => item.value === category)) throw new Error("Choose a valid loan category.");
      const dueDate = input.dueDate;
      const account = await db.getFirstAsync<{ is_archived: number }>("SELECT is_archived FROM accounts WHERE id = ?", input.accountId);
      if (!account || account.is_archived) throw new Error("Choose an active account.");
      const now = new Date().toISOString();
      await db.withTransactionAsync(async () => {
        await db.runAsync(
          "INSERT INTO loans (id, name, principal_minor, monthly_interest_rate_bps, interest_type, term_months, start_date, due_date, status, account_id, notes, created_at, updated_at, category) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)",
          input.id, input.name.trim(), input.principalMinor, input.monthlyInterestRateBps, input.interestType,
          input.termMonths, input.startDate, dueDate, input.accountId, input.notes?.trim() || null, now, now, category,
        );
        if (LOAN_CATEGORIES.find(item => item.value === category)?.createsCashInflow) {
          await db.runAsync(
            "INSERT INTO transactions (id, account_id, category_id, transfer_group_id, transfer_direction, type, amount_minor, description, notes, occurred_at, created_at, updated_at) " +
            "VALUES (?, ?, 'cat-income-loan', NULL, NULL, 'income', ?, ?, ?, ?, ?, ?)",
            "loan-" + input.id, input.accountId, input.principalMinor, input.name.trim(), input.notes?.trim() || null,
            input.startDate, now, now,
          );
        }
      });
    },
    async update(input: CreateLoanInput): Promise<void> {
      assertPositiveMinorUnits(input.principalMinor);
      if (!input.name.trim()) throw new Error("Enter a loan name.");
      if (!Number.isSafeInteger(input.monthlyInterestRateBps) || input.monthlyInterestRateBps < 0 || input.monthlyInterestRateBps > 10_000) throw new Error("Enter a monthly interest rate between 0 and 100%.");
      if (!Number.isInteger(input.termMonths) || input.termMonths <= 0) throw new Error("Term must be a positive number of months.");
      if (compareDates(input.startDate, input.dueDate) >= 0) throw new Error("End date must be after the start date.");
      const account = await db.getFirstAsync<{ is_archived: number }>("SELECT is_archived FROM accounts WHERE id = ?", input.accountId);
      if (!account || account.is_archived) throw new Error("Choose an active account.");
      const current = await getLoanRow(input.id);
      if (!current) throw new Error("Loan was not found.");
      const category = input.category ?? current.category;
      if (!LOAN_CATEGORIES.some(item => item.value === category)) throw new Error("Choose a valid loan category.");
      const paymentCount = await db.getFirstAsync<{ count: number }>("SELECT COUNT(*) AS count FROM loan_payments WHERE loan_id = ?", input.id);
      if ((paymentCount?.count ?? 0) > 0) {
        const current = await getLoanRow(input.id);
        if (!current) throw new Error("Loan was not found.");
        if (current.principal_minor !== input.principalMinor || current.monthly_interest_rate_bps !== input.monthlyInterestRateBps || current.interest_type !== input.interestType || current.term_months !== input.termMonths || current.start_date !== input.startDate || current.account_id !== input.accountId || current.category !== category) {
          throw new Error("Loan terms and linked account cannot be changed after payments have been recorded.");
        }
      }
      const now = new Date().toISOString();
      await db.withTransactionAsync(async () => {
        const result = await db.runAsync("UPDATE loans SET name=?, principal_minor=?, monthly_interest_rate_bps=?, interest_type=?, term_months=?, start_date=?, due_date=?, account_id=?, notes=?, category=?, updated_at=? WHERE id=?", input.name.trim(), input.principalMinor, input.monthlyInterestRateBps, input.interestType, input.termMonths, input.startDate, input.dueDate, input.accountId, input.notes?.trim() || null, category, now, input.id);
        if (result.changes === 0) throw new Error("Loan was not found.");
        if (LOAN_CATEGORIES.find(item => item.value === category)?.createsCashInflow) {
          const linked = await db.runAsync(
            "UPDATE transactions SET account_id=?, amount_minor=?, description=?, notes=?, occurred_at=?, updated_at=? WHERE id=? AND deleted_at IS NULL",
            input.accountId, input.principalMinor, input.name.trim(), input.notes?.trim() || null, input.startDate, now, "loan-" + input.id,
          );
          if (linked.changes !== 1) {
            await db.runAsync(
              "INSERT INTO transactions (id, account_id, category_id, transfer_group_id, transfer_direction, type, amount_minor, description, notes, occurred_at, created_at, updated_at) " +
              "VALUES (?, ?, 'cat-income-loan', NULL, NULL, 'income', ?, ?, ?, ?, ?, ?)",
              "loan-" + input.id, input.accountId, input.principalMinor, input.name.trim(),
              input.notes?.trim() || null, input.startDate, now, now,
            );
          }
        } else {
          await db.runAsync("UPDATE transactions SET deleted_at=?, updated_at=? WHERE id=? AND deleted_at IS NULL", now, now, "loan-" + input.id);
        }
      });
    },
    async deletePayment(paymentId: string): Promise<void> {
      const payment = await db.getFirstAsync<{ id: string; loan_id: string }>(
        "SELECT id, loan_id FROM loan_payments WHERE id = ?",
        paymentId,
      );
      if (!payment) throw new Error("Payment was not found.");

      await db.withTransactionAsync(async () => {
        const now = new Date().toISOString();
        await db.runAsync("UPDATE transactions SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL", now, now, "loan-payment-" + paymentId);
        await db.runAsync("DELETE FROM loan_payments WHERE id = ?", paymentId);

        const loan = await getLoanRow(payment.loan_id);
        if (!loan) throw new Error("Loan was not found.");
        const state = await calculateRemaining(payment.loan_id);
        const nextStatus = state.remainingPrincipalMinor === 0 && state.remainingInterestMinor === 0
          ? "paid"
          : loan.status === "paused" ? "paused" : "active";
        await db.runAsync("UPDATE loans SET status=?, updated_at=? WHERE id=?", nextStatus, now, payment.loan_id);
      });
    },

    async recordPayment(input: CreateLoanPaymentInput): Promise<void> {
      const manualPrincipalMinor = input.principalPaidMinor ?? 0;
      const manualInterestMinor = input.interestPaidMinor ?? 0;
      const allocationMethod = input.allocationMethod ?? (input.amountMinor !== undefined ? "automatic" : "manual");
      if (allocationMethod === "manual" && (!Number.isSafeInteger(manualPrincipalMinor) || manualPrincipalMinor < 0)) throw new Error("Principal must be zero or a positive amount.");
      if (allocationMethod === "manual" && (!Number.isSafeInteger(manualInterestMinor) || manualInterestMinor < 0)) throw new Error("Interest must be zero or a positive amount.");
      const requestedAmountMinor = input.amountMinor ?? manualPrincipalMinor + manualInterestMinor;
      assertPositiveMinorUnits(requestedAmountMinor);
      compareDates(input.paymentDate, input.paymentDate);

      await db.withTransactionAsync(async () => {
        const loan = await getLoanRow(input.loanId);
        if (!loan) throw new Error("Loan was not found.");
        if (loan.status === "paid") throw new Error("This loan is already paid.");

        const state = await calculateRemaining(input.loanId);
        if (compareDates(input.paymentDate, loan.start_date) < 0) {
          throw new Error("Payment date cannot be earlier than the loan start date.");
        }
        if (compareDates(input.paymentDate, state.previousPaymentDate) < 0) {
          throw new Error("Payment date cannot be earlier than the previous payment.");
        }

        const allocation = allocationMethod === "automatic"
          ? calculateLoanPaymentPreview(
              {
                principalMinor: loan.principal_minor,
                monthlyRateBps: loan.monthly_interest_rate_bps,
                termMonths: loan.term_months,
                interestType: loan.interest_type,
                startDate: loan.start_date,
              },
              state.paymentState,
              { amountMinor: requestedAmountMinor, paymentDate: input.paymentDate },
            )
          : null;
        const principalPaidMinor = allocation?.principalPaidMinor ?? manualPrincipalMinor;
        const interestPaidMinor = allocation?.interestPaidMinor ?? manualInterestMinor;
        const amountMinor = principalPaidMinor + interestPaidMinor;
        if (allocation && requestedAmountMinor > allocation.maxPayableMinor) throw new Error("Payment exceeds the remaining loan obligation.");
        if (principalPaidMinor > state.remainingPrincipalMinor) throw new Error("Principal payment exceeds the remaining loan principal.");
        const availableInterestMinor = allocation && loan.interest_type === "reducing_balance"
          ? allocation.accruedInterestDueMinor
          : state.remainingInterestMinor;
        if (interestPaidMinor > availableInterestMinor) throw new Error("Interest payment exceeds the remaining scheduled interest.");
        const remainingPrincipalMinor = state.remainingPrincipalMinor - principalPaidMinor;
        const remainingInterestMinor = loan.interest_type === "reducing_balance" && allocation
          ? Math.max(0, availableInterestMinor - interestPaidMinor)
          : state.remainingInterestMinor - interestPaidMinor;
        const nextStatus = remainingPrincipalMinor === 0 && remainingInterestMinor === 0 ? "paid" : loan.status;
        const now = new Date().toISOString();

        await db.runAsync(
          "INSERT INTO loan_payments (id, loan_id, amount_minor, interest_paid_minor, principal_paid_minor, payment_date, notes, created_at, allocation_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          input.id, input.loanId, amountMinor, interestPaidMinor,
          principalPaidMinor, input.paymentDate, input.notes?.trim() || null, now, allocationMethod,
        );
        await db.runAsync(
          "INSERT INTO transactions (id, account_id, category_id, transfer_group_id, transfer_direction, type, amount_minor, description, notes, occurred_at, created_at, updated_at) " +
          "VALUES (?, ?, 'cat-expense-loan-payment', NULL, NULL, 'expense', ?, ?, ?, ?, ?, ?)",
          "loan-payment-" + input.id, loan.account_id, amountMinor, "Loan payment: " + loan.name,
          input.notes?.trim() || null, input.paymentDate, now, now,
        );
        await db.runAsync(
          "UPDATE loans SET status = ?, updated_at = ? WHERE id = ?",
          nextStatus, now, input.loanId,
        );
      });
    },
    async delete(id: string): Promise<void> {
      const loan = await db.getFirstAsync<{ id: string }>("SELECT id FROM loans WHERE id = ?", id);
      if (!loan) throw new Error("Loan was not found.");
      await db.withTransactionAsync(async () => {
        const now = new Date().toISOString();
        await db.runAsync(
          "UPDATE transactions SET deleted_at = ?, updated_at = ? WHERE id IN (SELECT 'loan-payment-' || id FROM loan_payments WHERE loan_id = ?) AND deleted_at IS NULL",
          now, now, id,
        );
        await db.runAsync("UPDATE transactions SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL", now, now, "loan-" + id);
        await db.runAsync("DELETE FROM loan_payments WHERE loan_id = ?", id);
        const result = await db.runAsync("DELETE FROM loans WHERE id = ?", id);
        if (result.changes === 0) throw new Error("Loan was not found.");
      });
    },
    async pause(id: string): Promise<void> {
      const result = await db.runAsync("UPDATE loans SET status = 'paused', updated_at = ? WHERE id = ? AND status = 'active'", new Date().toISOString(), id);
      if (result.changes === 0) throw new Error("Only an active loan can be paused.");
    },
    async resume(id: string): Promise<void> {
      const result = await db.runAsync("UPDATE loans SET status = 'active', updated_at = ? WHERE id = ? AND status = 'paused'", new Date().toISOString(), id);
      if (result.changes === 0) throw new Error("Only a paused loan can be resumed.");
    },
  };
}