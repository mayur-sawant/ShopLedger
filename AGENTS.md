# ShopLedger

## Stack
- Node.js CommonJS application using Express 4 and body-parser.
- Browser UI is static HTML, CSS, and JavaScript served from `public/`.
- Application data is read from and written to `data/db.json` by `lib/store.js`.
- GST slabs, coupon definitions, shop details, and port are in `config.js`.

## Module map
- `routes/products.js` — product listing/search and active coupon endpoints.
- `routes/orders.js` — order listing/lookup, order placement, and cancellation endpoints.
- `routes/customers.js` — customer listing and Khata settlement endpoint.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and admin export endpoints.
- `lib/coupons.js` — coupon normalization, lookup, validation, discount calculation, and listing.
- `lib/dates.js` — current date, date-key normalization, and fiscal-year helpers.
- `lib/inventory.js` — product lookup, sellable stock, stock checks/reservation/release, and summary.
- `lib/invoice.js` — invoice figure calculation and printable HTML rendering.
- `lib/ledger.js` — customer lookup/listing, Khata charges/reversals, and settlements.
- `lib/orders.js` — order creation, lookup, cancellation, and filtered listing.
- `lib/pricing.js` — subtotal, coupon discount delegation, GST line totals, and cart totals.
- `lib/reports.js` — dashboard summary and invoice-versus-order GST reconciliation.
- `lib/store.js` — synchronous JSON read/write and bounded audit-log append.
- `lib/tax.js` — item GST rate resolution and CGST/SGST split.

## Commands
- Start the app: `node server.js` (listens on `PORT` or port 3000).
- Run tests: `node --test` (Node's built-in test runner; no test files are currently present).

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
Invoice total and GST breakdown do not match what the customer was billed.
Allowed files: `lib/invoice.js` (`lib/tax.js` only if truly needed).
