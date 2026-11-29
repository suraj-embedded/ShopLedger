# ShopLedger

## Stack

ShopLedger is a Node.js point-of-sale and Khata credit app. `server.js` uses CommonJS, Express 4 and body-parser to serve the JSON API and printable GST invoices.
The browser UI is plain HTML, CSS and JavaScript in `public/`. `lib/store.js` persists application data in `data/db.json`.

## Module map

- `routes/customers.js` lists Khata accounts and recent settlements, and records repayments.
- `routes/orders.js` creates, lists, retrieves and cancels orders.
- `routes/products.js` lists products with sellable stock and GST rates, and lists active coupons.
- `routes/reports.js` serves the dashboard, GST reconciliation, cart pricing preview and admin data export.
- `lib/coupons.js` normalizes and validates coupon codes and calculates discounts.
- `lib/dates.js` formats local dates, normalizes date filter input and derives fiscal-year labels.
- `lib/inventory.js` checks sellable stock, updates stock and reservations, and summarizes inventory.
- `lib/invoice.js` calculates invoice figures and renders printable HTML.
- `lib/ledger.js` calculates Khata balances, charges and reverses order debits, and records settlements.
- `lib/orders.js` assigns order IDs and dates, manages the order list and handles cancellation.
- `lib/pricing.js` allocates cart discounts across lines, applies GST and calculates checkout totals.
- `lib/reports.js` builds dashboard totals and compares invoice figures with stored order figures.
- `lib/store.js` reads and writes the JSON database and maintains its audit log.
- `lib/tax.js` resolves item GST rates and splits GST into CGST and SGST.

## Commands

- `npm start` runs `node server.js`. Set `PORT` to override the default of 3000.
- `node --test` runs Node's built-in test runner. The repository currently has no project tests, and `npm test` is a placeholder that exits with an error.

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the modules the ticket is about.
3. Use in-memory data for tests. Tests must never read or write `data/db.json`.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

The printable invoice total and GST breakdown can differ from what the customer was billed. Checkout applies GST to discounted lines using HSN slabs. The invoice recalculates GST on gross lines and applies the coupon afterward.

Allowed files are `lib/invoice.js` and, only if the fix requires it, `lib/tax.js`.
