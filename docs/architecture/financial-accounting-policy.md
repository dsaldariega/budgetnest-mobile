# Mobile Financial Accounting Policy

## Cash-flow convention

- Income is money actually received and increases the selected account.
- Expense is money actually paid and decreases the selected account.
- Transfers move money between owned accounts without changing combined funds or net cash flow.
- All balances use integer minor units; currencies are never combined.

## Loan categories and disbursement

Loans have a user-defined name and a separate category that controls the initial cash movement:

| Category | Initial account movement |
| --- | --- |
| Personal / Cash | Adds the loan principal to the selected account |
| Car / Auto | No account movement; financing is assumed paid to the seller |
| Housing / Mortgage | No account movement; financing is assumed paid to the seller |
| Other | Adds the loan principal to the selected account |

The category is stored on the loan. Existing loans are migrated as Personal / Cash to preserve their prior inflow behavior. Creating a car or housing loan records the liability only; it must not create an artificial inflow or deduction. Actual down payments and other payments are recorded separately as ordinary transactions.

Only Personal / Cash and Other loans create a linked income transaction. Deleting the loan removes that linked inflow, if one exists.

## Loan repayments

A repayment explicitly records two amounts:

- **Principal paid** reduces the outstanding principal.
- **Interest paid** reduces the remaining scheduled interest and represents the borrowing cost.

The account outflow is the sum of principal and interest and is recorded once as a linked loan-payment transaction. The loan payment history retains the two components. Deleting a payment soft-deletes its single linked outflow and recomputes the outstanding principal and interest from the remaining recorded payments; it does not reallocate the user's entered split.

The current transaction model represents cash outflows as expense transactions. Therefore, Reports expense/outflow totals and budgets include the full repayment amount. The loan detail screen separately identifies principal and interest. This is a cash-flow convention, not a full double-entry balance-sheet ledger.

## Other linked workflows

- Subscription payments create one expense transaction on the linked account.
- Savings-goal contributions create one expense transaction on the linked account.
- Linked transaction rows may be hidden from ordinary transaction history where a dedicated screen already shows the event, but remain included once in balances and cash-flow totals.
- Transfers are excluded from income, expenses, and net cash flow.
