# TODO

- [x] Investigate missing Midtrans Snap popup when proceeding to payment.
- [x] Inspect checkout API response to ensure snap_token returned.
- [ ] Verify frontend flow maintains payment process before order history redirect.
- [x] Implement fix and test Midtrans popup flow.
- [ ] Remove "My Returns" menu from profile page.
- [x] Add pagination to order history view.
  - [x] Ensure backend order history API returns paginated payload.
  - [x] Update frontend order history page to render pagination controls and navigate pages.
- [x] Add pagination to catalog listings.
  - [x] Confirm product listing endpoint supports pagination params and metadata.
  - [x] Wire up frontend catalog views to request specific pages and render pagination UI.
- [x] Update payment flow so cancelled Snap results in pending orders and successful payments mark paid.
  - [x] Map Midtrans status updates to internal Pending/Paid states.
  - [x] Persist status changes and expose via APIs/UI.
- [x] Fix Forgot Password via OTP.

  - [x] Backend endpoints: /api/auth/forgot/request and /api/auth/forgot/verify.
  - [x] Allow Google-only users to set website password through the flow.
  - [x] Frontend modal to request email -> OTP -> set password -> auto-login.
  - [x] Add password show/hide toggles to reset fields.

- [x] Add password visibility toggles across auth forms.

  - [x] Login modal show/hide password.
  - [x] Register drawer existing toggle (kept).
  - [x] Forgot password modal toggles for new + confirm password.

- [x] Implement Buy Now direct checkout.
  - [x] Backend already has /api/checkout/direct endpoint.
  - [x] Product page uses direct checkout without mutating cart.
  - [x] Redirects immediately to /payment/process with order_id & snap token.
  - [ ] Future: allow selecting shipping method & address inline before payment.

## Midtrans Fee & Grand Total

- [x] Add migration for midtrans_fee & grand_total
- [x] Compute fee (percent w/ flat minimum) on checkout & directCheckout
- [x] Expose midtrans_fee and grand_total via order list/show and checkout responses
- [x] Update frontend shipment page to preview Midtrans Fee and Grand Total
- [x] Add environment overrides MIDTRANS_FEE_PERCENT / MIDTRANS_FEE_FLAT in .env
- [ ] Add admin settings UI to adjust fee values dynamically
