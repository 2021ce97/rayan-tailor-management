import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listOrderDrafts, removeOrderDraft, storeOrderDraft } from '../src/lib/orderDrafts.ts';

test('unfinished bills survive reload, stay scoped to staff and clear by saved order ID', () => {
  const values = { customerName: 'Demo', measurements: { chest: 40 }, garmentSelections: [], paidAmount: 250 };
  const first = { id: 'order-one', updatedAt: '2026-12-21T09:00:00Z', values };
  const second = { id: 'order-two', updatedAt: '2026-12-22T09:00:00Z', values };
  const browserStorage = () => ({
    setItem(key, value) { Object.defineProperty(this, key, { value, enumerable: true, configurable: true }); },
    getItem(key) { return this[key] ?? null; },
    removeItem(key) { delete this[key]; },
  });
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const storage = browserStorage();
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
  try {
    assert.equal(storeOrderDraft('staff@shop.test', first), true);
    assert.equal(storeOrderDraft('staff@shop.test', second), true);
    assert.equal(storeOrderDraft('other@shop.test', first), true);
    const reopened = Object.assign(browserStorage(), Object.fromEntries(Object.entries(storage).filter(([key]) => key.startsWith('rayan.'))));
    Object.defineProperty(globalThis, 'localStorage', { value: reopened, configurable: true });
    assert.deepEqual(listOrderDrafts('staff@shop.test'), [second, first]);
    assert.deepEqual(listOrderDrafts('other@shop.test'), [first]);
    assert.equal(removeOrderDraft('staff@shop.test', first.id), true);
    assert.deepEqual(listOrderDrafts('staff@shop.test'), [second]);
    assert.deepEqual(listOrderDrafts('other@shop.test'), [first]);
    reopened.setItem('rayan.order-draft.v1:staff%40shop.test:broken', '{');
    assert.deepEqual(listOrderDrafts('staff@shop.test'), [second]);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});
