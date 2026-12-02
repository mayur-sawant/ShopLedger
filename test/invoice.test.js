'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function line(name, price, qty, hsn, gstRate) {
  return { name, sku: name, price, qty, hsn, gstRate };
}

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: order #1001 invoice matches checkout HSN slabs',
    coupon: '',
    items: [
      line('Assam CTC Masala Chai 250g', 140, 2, '0902', undefined),
      line('Unpolished Toor Dal 1kg', 165, 2, '0713', undefined)
    ],
    invoiceExpected: {
      subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9,
      rows: [
        { name: 'Assam CTC Masala Chai 250g', sku: 'Assam CTC Masala Chai 250g', hsn: '0902', qty: 2, price: 140, gstPercent: 18, line: 280, lineTax: 50.4 },
        { name: 'Unpolished Toor Dal 1kg', sku: 'Unpolished Toor Dal 1kg', hsn: '0713', qty: 2, price: 165, gstPercent: 5, line: 330, lineTax: 16.5 }
      ]
    },
    checkoutExpected: { subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1002 invoice discounts before HSN GST',
    coupon: 'SAVE10',
    items: [
      line('Indrayani Basmati Rice 5kg', 640, 1, '1006', undefined),
      line('Cold-Pressed Sunflower Oil 1L', 190, 2, '1512', undefined)
    ],
    invoiceExpected: {
      subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9,
      rows: [
        { name: 'Indrayani Basmati Rice 5kg', sku: 'Indrayani Basmati Rice 5kg', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 28.8 },
        { name: 'Cold-Pressed Sunflower Oil 1L', sku: 'Cold-Pressed Sunflower Oil 1L', hsn: '1512', qty: 2, price: 190, gstPercent: 5, line: 380, lineTax: 17.1 }
      ]
    },
    checkoutExpected: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1004 invoice honors SAVE10 cap before GST',
    coupon: 'SAVE10',
    items: [line('Cold-Pressed Groundnut Oil 5L', 1120, 2, '1508', undefined)],
    invoiceExpected: {
      subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
      rows: [
        { name: 'Cold-Pressed Groundnut Oil 5L', sku: 'Cold-Pressed Groundnut Oil 5L', hsn: '1508', qty: 2, price: 1120, gstPercent: 5, line: 2240, lineTax: 104.5 }
      ]
    },
    checkoutExpected: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1008 all 18% items without a coupon matches checkout',
    coupon: '',
    items: [
      line('Assam CTC Masala Chai 250g', 140, 1, '0902', undefined),
      line('Kokum Sherbet Concentrate 750ml', 180, 2, '2106', undefined)
    ],
    invoiceExpected: {
      subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590,
      rows: [
        { name: 'Assam CTC Masala Chai 250g', sku: 'Assam CTC Masala Chai 250g', hsn: '0902', qty: 1, price: 140, gstPercent: 18, line: 140, lineTax: 25.2 },
        { name: 'Kokum Sherbet Concentrate 750ml', sku: 'Kokum Sherbet Concentrate 750ml', hsn: '2106', qty: 2, price: 180, gstPercent: 18, line: 360, lineTax: 64.8 }
      ]
    },
    checkoutExpected: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 }
  }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    const order = { items: scenario.items, coupon: scenario.coupon };
    const invoiceResult = invoice.computeInvoiceFigures(order);
    const checkoutResult = pricing.computeTotals(scenario.items, scenario.coupon);

    assert.deepEqual(invoiceResult, scenario.invoiceExpected);
    assert.deepEqual(
      {
        subtotal: checkoutResult.subtotal,
        discount: checkoutResult.discount,
        tax: checkoutResult.tax,
        cgst: checkoutResult.cgst,
        sgst: checkoutResult.sgst,
        total: checkoutResult.total
      },
      scenario.checkoutExpected
    );
  });
}


test('Invoice figures match checkout totals and per-line HSN GST after discounts', () => {
  for (const scenario of cases) {
    const invoiceResult = invoice.computeInvoiceFigures({ items: scenario.items, coupon: scenario.coupon });
    const checkoutResult = pricing.computeTotals(scenario.items, scenario.coupon);

    assert.deepEqual(
      {
        subtotal: invoiceResult.subtotal,
        discount: invoiceResult.discount,
        tax: invoiceResult.tax,
        cgst: invoiceResult.cgst,
        sgst: invoiceResult.sgst,
        total: invoiceResult.total
      },
      {
        subtotal: checkoutResult.subtotal,
        discount: checkoutResult.discount,
        tax: checkoutResult.tax,
        cgst: checkoutResult.cgst,
        sgst: checkoutResult.sgst,
        total: checkoutResult.total
      },
      scenario.name
    );

    assert.deepEqual(
      invoiceResult.rows.map(row => ({ gstPercent: row.gstPercent, lineTax: row.lineTax })),
      checkoutResult.lines.map(line => ({ gstPercent: line.gstPercent, lineTax: line.tax })),
      scenario.name
    );

    if (checkoutResult.discount) {
      const html = invoice.render({ items: scenario.items, coupon: scenario.coupon });
      assert.ok(
        html.indexOf('Coupon Discount') < html.indexOf('CGST + SGST (Total GST)'),
        'invoice shows coupon discount before GST'
      );
    }
  }
});

