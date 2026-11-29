const test = require('node:test');
const assert = require('node:assert');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');
const config = require('../config');

// HSN-only lines deliberately omit gstRate so the configured slab applies.
const cases = [
  {
    name: '#1001 prints the 5% and 12% HSN slabs',
    order: {
      id: 1001,
      coupon: '',
      items: [
        { name: 'Dal', price: 165, qty: 2, hsn: '0713' },
        { name: 'Butter', price: 260, qty: 1, hsn: '0405' },
      ],
    },
    checkout: { subtotal: 590, discount: 0, tax: 47.70, cgst: 23.85, sgst: 23.85, total: 637.70 },
    printed: { subtotal: 590, discount: 0, tax: 47.70, cgst: 23.85, sgst: 23.85, total: 637.70 },
    invoiceRows: [
      { hsn: '0713', gstPercent: 5, lineTax: 16.50 },
      { hsn: '0405', gstPercent: 12, lineTax: 31.20 },
    ],
  },
  {
    name: '#1002 applies SAVE10 before GST',
    order: {
      id: 1002,
      coupon: 'SAVE10',
      items: [
        { name: 'Rice', price: 640, qty: 1, hsn: '1006' },
        { name: 'Sunflower oil', price: 190, qty: 2, hsn: '1512' },
      ],
    },
    checkout: { subtotal: 1020, discount: 102, tax: 45.90, cgst: 22.95, sgst: 22.95, total: 963.90 },
    printed: { subtotal: 1020, discount: 102, tax: 45.90, cgst: 22.95, sgst: 22.95, total: 963.90 },
    invoiceRows: [
      { hsn: '1006', gstPercent: 5, lineTax: 28.80 },
      { hsn: '1512', gstPercent: 5, lineTax: 17.10 },
    ],
  },
  {
    name: '#1004 caps SAVE10 at 150 rupees before GST',
    order: {
      id: 1004,
      coupon: 'SAVE10',
      items: [{ name: 'Groundnut oil', price: 1120, qty: 2, hsn: '1508' }],
    },
    checkout: { subtotal: 2240, discount: 150, tax: 104.50, cgst: 52.25, sgst: 52.25, total: 2194.50 },
    printed: { subtotal: 2240, discount: 150, tax: 104.50, cgst: 52.25, sgst: 52.25, total: 2194.50 },
    invoiceRows: [{ hsn: '1508', gstPercent: 5, lineTax: 104.50 }],
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008 matches checkout at 18% without a coupon',
    order: {
      id: 1008,
      coupon: '',
      items: [
        { name: 'Tea', price: 140, qty: 1, hsn: '0902', gstRate: 18 },
        { name: 'Sherbet', price: 180, qty: 2, hsn: '2106' },
      ],
    },
    checkout: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
    printed: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 },
    invoiceRows: [
      { hsn: '0902', gstPercent: 18, lineTax: 25.20 },
      { hsn: '2106', gstPercent: 18, lineTax: 64.80 },
    ],
  },
];

function amounts({ subtotal, discount, tax, cgst, sgst, total }) {
  return { subtotal, discount, tax, cgst, sgst, total };
}

for (const example of cases) {
  test(example.name, () => {
    const { order } = example;
    const billed = pricing.computeTotals(order.items, order.coupon);
    const printed = invoice.computeInvoiceFigures(order);

    assert.deepStrictEqual(amounts(billed), example.checkout, 'checkout amounts');
    assert.deepStrictEqual(amounts(printed), example.printed, 'invoice amounts');
    const rowTaxes = printed.rows.map(({ hsn, gstPercent, lineTax }) => ({ hsn, gstPercent, lineTax }));
    assert.deepStrictEqual(rowTaxes, example.invoiceRows, 'invoice GST by item');
  });
}

test('invoice matches checkout for mixed GST slabs after a capped coupon, including reprints', (t) => {
  const order = {
    coupon: 'SAVE10',
    items: [
      { name: 'Groundnut oil', hsn: '1508', price: 1120, qty: 2 },
      { name: 'Butter', hsn: '0405', price: 260, qty: 1 },
    ],
  };
  const billed = pricing.computeTotals(order.items, order.coupon);
  const printed = invoice.computeInvoiceFigures(order);

  assert.deepStrictEqual(amounts(billed), {
    subtotal: 2500, discount: 150, tax: 134.61, cgst: 67.31, sgst: 67.30, total: 2484.61,
  });
  assert.deepStrictEqual(amounts(printed), amounts(billed));
  assert.deepStrictEqual(
    printed.rows.map(({ hsn, gstPercent, lineTax }) => ({ hsn, gstPercent, lineTax })),
    [
      { hsn: '1508', gstPercent: 5, lineTax: 105.28 },
      { hsn: '0405', gstPercent: 12, lineTax: 29.33 },
    ]
  );

  const savedOrder = { ...order, ...amounts(billed) };
  const wasActive = config.coupons.SAVE10.active;
  t.after(() => { config.coupons.SAVE10.active = wasActive; });
  config.coupons.SAVE10.active = false;
  assert.deepStrictEqual(invoice.computeInvoiceFigures(savedOrder), printed, 'reprint after coupon expiry');
});
