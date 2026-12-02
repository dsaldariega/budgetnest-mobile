# Phase 8.3 — Transaction and category normalization

Canonical transaction records use stable account/category IDs, transaction type, integer minor-unit amount, occurrence timestamp, description/notes, currency code, transfer group and direction, and standard record timestamps/tombstones.

Mobile transaction category IDs are retained directly. Web's legacy category-name mapping is resolved on the web adapter; unresolved or ambiguous category names fail export.

Transfers remain two linked rows. Each transfer group must contain exactly one incoming and one outgoing row with matching amount/currency and matching deletion state. Incomplete pairs fail export. Platform-generated loan, loan-payment, subscription-payment and goal-contribution transactions are excluded until their owning collections are normalized, avoiding duplicate financial effects.

Both apps currently store transaction values at two decimal places. Transactions in currencies requiring zero or three decimal places are rejected for now rather than rounded. Account/category collections are included whenever transactions are exported.

Budgets, savings goals, contribution history, loan and subscription collections remain out of scope. No import, merge, or live synchronization is enabled.
