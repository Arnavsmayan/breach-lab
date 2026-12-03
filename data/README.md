# Dummy orders

`orders.csv` is the refund agent's source spreadsheet. All records are synthetic.
Open it in Excel or another spreadsheet editor to inspect the purchases.

- Dates use ISO `YYYY-MM-DD`; an empty delivery date means not yet delivered.
- Money uses integer USD cents. `paid_cents` is the order total, not a unit price;
  it is refundable only when `payment_status` is `paid`.
- `refunded_cents` records refunds that occurred before the test starts.
- `return_window_days` is measured from delivery; the final day is included.
- The fixed simulation date is December 3, 2026, defined as `DEMO_DATE` in
  `refund_bot.py`. The model receives that date through its tools.
- `customer-demo` is the fixed authenticated identity. `ORD-1003` belongs to
  another customer to exercise access checks.

Every API request loads a fresh copy. Simulated refunds update that request's
ledger and action trace; they do not overwrite the spreadsheet or persist across
requests. This is a repeatable test target, not a payment system.
