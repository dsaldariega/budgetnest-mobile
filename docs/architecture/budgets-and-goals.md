# Budgets and Savings Goals

Phase 6 adds local-first budget and savings-goal workflows.

## Budgets
Budgets are tied to one active account and one expense category. Spending is calculated from non-deleted expense transactions for that account/category inside the domain-defined budget window.
Supported periods are weekly, monthly, yearly, and custom. Weekly periods repeat every 7 days from the original start date. Monthly and yearly periods stay anchored to the original start day with end-of-month clamping. Custom periods use an explicit end date.
Budget spending never counts income or transfers.

## Savings goals
Savings goals are tied to an account for organizational context. Contributions are stored in goal_contributions and also create a linked savings expense transaction on the goal's account so the account balance reflects the cash movement. Legacy direct goal balances are preserved through legacy_current_amount_minor; new contributions are added on top for compatibility.

## Scope
Phase 6 intentionally keeps budgets and goals local. Backup/restore and cloud integrations remain later phases.


## Linked cash-flow behavior
Budgets remain tracking rules: their category and account determine which existing expense transactions count toward the budget, but creating or editing a budget does not change an account balance.

Savings goal contributions are real cash movements. Each contribution creates a linked savings expense transaction on the goal's account. The linked transaction is hidden from the normal Transactions and unified History lists because the goal contribution already appears in the dedicated savings history.

Loan cash flow is also linked to the selected account. Creating a loan records the principal as loan income on that account; recording a repayment records a loan-payment expense on the same account. Deleting the loan or a repayment removes the corresponding linked cash-flow transaction.

Subscription payments create linked expense transactions using the subscription's account and expense category. Deleting a payment removes the linked transaction. Once payments exist, the subscription's linked account and category cannot be changed so historical cash flow cannot silently move between accounts or categories.
