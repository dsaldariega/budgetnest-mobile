# Mobile Financial Accounting Policy

## Cash-flow convention

BudgetNest records account movements as positive amounts with a transaction type that determines their direction:

- **Income is an inflow:** add the amount to the selected account.
- **Expense is an outflow:** subtract the amount from the selected account.
- **Transfer is internal movement:** subtract from the source account and add the same amount to the destination account. It does not increase or decrease combined balances, income, expenses, or net cash flow.

Account balances are derived from opening balances plus non-deleted transaction movements. All calculations use integer minor units and currencies remain separate.

## Linked financial workflows

Linked workflows create exactly one corresponding account transaction so account balances and cash-flow reporting stay aligned, while dedicated screens retain their own detailed records:

- Creating a loan records the principal as a cash inflow on the selected account. Recording a repayment records the full payment amount as a cash outflow. Loan payment allocation separately tracks principal and interest against the outstanding obligation.
- Recording a subscription payment creates an expense transaction on its linked account/category and advances the next billing date.
- Recording a savings-goal contribution creates an expense transaction on its linked account under the Savings category.

Loan principal is classified as an **account cash inflow** for cash-flow purposes; it is borrowed money, not earned income or profit. The Income total therefore means money received by the accounts, not necessarily taxable or earned revenue.

Linked transaction rows are hidden from the ordinary Transactions list and unified financial History list where the dedicated loan, subscription, or goal history already represents the event. They remain included once in account balances, dashboard cash flow, reports, and applicable expense budgets. This avoids hiding real cash movement from totals while preventing duplicate activity rows.

Deleting a linked payment or contribution removes/soft-deletes its corresponding transaction in the same database transaction. Deleting a loan also removes its principal inflow and associated payment outflows. Deleting a subscription or goal removes its linked cash movements.

## Budgets and reports

- Budgets count non-deleted expense transactions matching their account, expense category, and budget period. They never count income or transfers.
- Dashboard and Reports sum non-deleted income and expense transactions by currency. Net cash flow is income inflows minus expense outflows.
- Expense breakdowns include linked loan repayments, subscription payments, and savings contributions because each is a real outflow.
- Transfers are excluded from income, expenses, and net cash flow because they only move money between the user's own accounts.
- Different currencies are never added together.
