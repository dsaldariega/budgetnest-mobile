import { addDays, addMonthsClamped, compareDates, daysInMonth } from "./dates";

export type LoanInterestType = "flat_rate" | "reducing_balance";

export type LoanTerms = {
  principalMinor: number;
  monthlyRateBps: number;
  termMonths: number;
  interestType: LoanInterestType;
};

export type LoanPayment = {
  amountMinor: number;
  paymentDate: string;
};

export type LoanAllocation = {
  interestPaidMinor: number;
  principalPaidMinor: number;
  remainingInterestMinor: number;
  remainingPrincipalMinor: number;
};

export type LoanSummary = {
  totalInterestMinor: number;
  totalPayableMinor: number;
  scheduledPaymentMinor: number;
  dueDate: string;
};

function validateTerms(terms: LoanTerms): void {
  if (!Number.isSafeInteger(terms.principalMinor) || terms.principalMinor <= 0) throw new Error("Principal must be positive.");
  if (!Number.isSafeInteger(terms.monthlyRateBps) || terms.monthlyRateBps < 0) throw new Error("Interest rate must be non-negative basis points.");
  if (!Number.isInteger(terms.termMonths) || terms.termMonths <= 0) throw new Error("Term must be a positive number of months.");
}

function roundMinor(value: number): number {
  return Math.max(0, Math.round(value));
}

export function calculateLoanSummary(terms: LoanTerms, startDate: string): LoanSummary {
  validateTerms(terms);
  compareDates(startDate, startDate);
  const monthlyRate = terms.monthlyRateBps / 10_000;
  let totalInterestMinor: number;
  let scheduledPaymentMinor: number;

  if (terms.interestType === "flat_rate") {
    totalInterestMinor = roundMinor(terms.principalMinor * monthlyRate * terms.termMonths);
    scheduledPaymentMinor = Math.ceil((terms.principalMinor + totalInterestMinor) / terms.termMonths);
  } else if (monthlyRate === 0) {
    totalInterestMinor = 0;
    scheduledPaymentMinor = Math.ceil(terms.principalMinor / terms.termMonths);
  } else {
    const factor = Math.pow(1 + monthlyRate, terms.termMonths);
    const payment = terms.principalMinor * (monthlyRate * factor) / (factor - 1);
    scheduledPaymentMinor = roundMinor(payment);
    totalInterestMinor = Math.max(0, scheduledPaymentMinor * terms.termMonths - terms.principalMinor);
  }

  return {
    totalInterestMinor,
    totalPayableMinor: terms.principalMinor + totalInterestMinor,
    scheduledPaymentMinor,
    dueDate: addMonthsClamped(startDate, terms.termMonths),
  };
}

function accruedInterest(
  balanceMinor: number,
  monthlyRateBps: number,
  fromDate: string,
  toDate: string,
): number {
  if (compareDates(toDate, fromDate) < 0) throw new Error("Payment dates must be in chronological order.");
  let cursor = fromDate;
  let interest = 0;
  while (compareDates(cursor, toDate) < 0) {
    const nextDay = addDays(cursor, 1);
    const dailyRate = monthlyRateBps / 10_000 / daysInMonth(cursor);
    interest += balanceMinor * dailyRate;
    cursor = nextDay;
  }
  return roundMinor(interest);
}

export function allocateLoanPayment(input: {
  terms: LoanTerms;
  previousPaymentDate: string;
  payment: LoanPayment;
  remainingPrincipalMinor: number;
  remainingInterestMinor: number;
}): LoanAllocation {
  validateTerms(input.terms);
  if (!Number.isSafeInteger(input.payment.amountMinor) || input.payment.amountMinor <= 0) throw new Error("Payment must be positive.");
  if (!Number.isSafeInteger(input.remainingPrincipalMinor) || input.remainingPrincipalMinor < 0) throw new Error("Remaining principal is invalid.");
  if (!Number.isSafeInteger(input.remainingInterestMinor) || input.remainingInterestMinor < 0) throw new Error("Remaining interest is invalid.");
  if (compareDates(input.payment.paymentDate, input.previousPaymentDate) < 0) {
    throw new Error("Payment date is earlier than the previous payment.");
  }
  if (input.payment.amountMinor > input.remainingPrincipalMinor + input.remainingInterestMinor) {
    throw new Error("Payment exceeds the remaining loan obligation.");
  }

  const principalBasis = input.terms.interestType === "flat_rate"
    ? input.terms.principalMinor
    : input.remainingPrincipalMinor;
  const interestDue = input.terms.interestType === "flat_rate"
    ? Math.min(input.remainingInterestMinor, roundMinor(principalBasis * (input.terms.monthlyRateBps / 10_000)))
    : Math.min(
      input.remainingInterestMinor,
      accruedInterest(
        principalBasis,
        input.terms.monthlyRateBps,
        input.previousPaymentDate,
        input.payment.paymentDate,
      ),
    );
  // For flat-rate loans, an amount that exceeds the current interest and
  // remaining principal may also settle the remaining future interest.
  const futureInterestSettlement = input.terms.interestType === "flat_rate"
    ? Math.max(0, input.payment.amountMinor - interestDue - input.remainingPrincipalMinor)
    : 0;
  const interestPaidMinor = Math.min(
    input.remainingInterestMinor,
    Math.min(input.payment.amountMinor, interestDue + futureInterestSettlement),
  );
  const principalPaidMinor = Math.min(
    input.remainingPrincipalMinor,
    input.payment.amountMinor - interestPaidMinor,
  );

  return {
    interestPaidMinor,
    principalPaidMinor,
    remainingInterestMinor: input.remainingInterestMinor - interestPaidMinor,
    remainingPrincipalMinor: input.remainingPrincipalMinor - principalPaidMinor,
  };
}

export type LoanCalculationInput = LoanTerms & { startDate: string };
export type LoanPaymentForCalculation = {
  paymentDate: string;
  principalPaidMinor: number;
  interestPaidMinor: number;
  createdAt: string;
};
export type LoanPaymentState = {
  outstandingPrincipalMinor: number;
  accruedInterestMinor: number;
  flatInterestAccruedMinor: number;
  totalInterestPaidMinor: number;
  lastPaymentDate: string;
};
export type LoanPaymentPreview = {
  accruedInterestDueMinor: number;
  principalPaidMinor: number;
  interestPaidMinor: number;
  remainingPrincipalMinor: number;
  maxPayableMinor: number;
  futureInterestPaidMinor: number;
};

function monthsBetween(from: string, to: string): number {
  if (compareDates(to, from) < 0) throw new Error("Payment dates must be in chronological order.");
  const [year, month, day] = from.split("-").map(Number);
  const target = new Date(to + "T00:00:00.000Z");
  const atOffset = (offset: number) => {
    const monthIndex = month - 1 + offset;
    const y = year + Math.floor(monthIndex / 12);
    const m = ((monthIndex % 12) + 12) % 12;
    const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return Date.UTC(y, m, Math.min(day, lastDay));
  };
  let whole = (target.getUTCFullYear() - year) * 12 + target.getUTCMonth() + 1 - month;
  if (atOffset(whole) > target.getTime()) whole -= 1;
  const start = atOffset(whole);
  const next = atOffset(whole + 1);
  return Math.max(0, whole + (target.getTime() - start) / (next - start));
}

export function calculateLoanPaymentState(
  loan: LoanCalculationInput,
  payments: readonly LoanPaymentForCalculation[],
): LoanPaymentState {
  validateTerms(loan);
  compareDates(loan.startDate, loan.startDate);
  let outstandingPrincipalMinor = loan.principalMinor;
  let accruedInterestMinor = 0;
  let flatInterestAccruedMinor = 0;
  let totalInterestPaidMinor = 0;
  let lastPaymentDate = loan.startDate;
  const monthlyRate = loan.monthlyRateBps / 10_000;
  const totalFlatInterestMinor = roundMinor(loan.principalMinor * monthlyRate * loan.termMonths);
  for (const payment of [...payments].sort((a, b) => a.paymentDate.localeCompare(b.paymentDate) || a.createdAt.localeCompare(b.createdAt))) {
    if (compareDates(payment.paymentDate, loan.startDate) < 0) throw new Error("A payment date cannot be before the loan start date.");
    const elapsed = monthsBetween(lastPaymentDate, payment.paymentDate);
    if (loan.interestType === "flat_rate") {
      flatInterestAccruedMinor = roundMinor(Math.min(totalFlatInterestMinor, flatInterestAccruedMinor + loan.principalMinor * monthlyRate * elapsed));
      accruedInterestMinor = roundMinor(Math.max(0, flatInterestAccruedMinor - totalInterestPaidMinor));
    } else {
      accruedInterestMinor = roundMinor(accruedInterestMinor + outstandingPrincipalMinor * monthlyRate * elapsed);
    }
    totalInterestPaidMinor = roundMinor(totalInterestPaidMinor + payment.interestPaidMinor);
    accruedInterestMinor = roundMinor(Math.max(0, accruedInterestMinor - payment.interestPaidMinor));
    outstandingPrincipalMinor = roundMinor(Math.max(0, outstandingPrincipalMinor - payment.principalPaidMinor));
    lastPaymentDate = payment.paymentDate;
  }
  return { outstandingPrincipalMinor, accruedInterestMinor, flatInterestAccruedMinor, totalInterestPaidMinor, lastPaymentDate };
}

export function calculateLoanPaymentPreview(
  loan: LoanCalculationInput,
  state: LoanPaymentState,
  payment: { amountMinor: number; paymentDate: string },
): LoanPaymentPreview {
  if (compareDates(payment.paymentDate, loan.startDate) < 0) throw new Error("Payment date cannot be before the loan start date.");
  if (compareDates(payment.paymentDate, state.lastPaymentDate) < 0) throw new Error("Payment date cannot be earlier than the previous payment.");
  if (!Number.isSafeInteger(payment.amountMinor) || payment.amountMinor < 0) throw new Error("Payment amount must be zero or greater.");
  const elapsed = monthsBetween(state.lastPaymentDate, payment.paymentDate);
  const monthlyRate = loan.monthlyRateBps / 10_000;
  const isFlat = loan.interestType === "flat_rate";
  const totalFlatInterestMinor = roundMinor(loan.principalMinor * monthlyRate * loan.termMonths);
  const flatInterestAccruedMinor = isFlat
    ? roundMinor(Math.min(totalFlatInterestMinor, state.flatInterestAccruedMinor + loan.principalMinor * monthlyRate * elapsed))
    : state.flatInterestAccruedMinor;
  const accruedInterestDueMinor = isFlat
    ? roundMinor(Math.max(0, flatInterestAccruedMinor - state.totalInterestPaidMinor))
    : roundMinor(state.accruedInterestMinor + state.outstandingPrincipalMinor * monthlyRate * elapsed);
  const amount = payment.amountMinor;
  const principalPaidMinor = roundMinor(Math.min(Math.max(0, amount - accruedInterestDueMinor), state.outstandingPrincipalMinor));
  const futureFlatInterest = isFlat ? Math.max(0, totalFlatInterestMinor - state.totalInterestPaidMinor - accruedInterestDueMinor) : 0;
  const futureInterestPaidMinor = roundMinor(Math.min(Math.max(0, amount - accruedInterestDueMinor - principalPaidMinor), futureFlatInterest));
  const interestPaidMinor = roundMinor(Math.min(amount, accruedInterestDueMinor) + futureInterestPaidMinor);
  const maxPayableMinor = isFlat
    ? roundMinor(state.outstandingPrincipalMinor + Math.max(0, totalFlatInterestMinor - state.totalInterestPaidMinor))
    : roundMinor(state.outstandingPrincipalMinor + accruedInterestDueMinor);
  return {
    accruedInterestDueMinor, principalPaidMinor, interestPaidMinor,
    remainingPrincipalMinor: roundMinor(Math.max(0, state.outstandingPrincipalMinor - principalPaidMinor)),
    maxPayableMinor, futureInterestPaidMinor,
  };
}