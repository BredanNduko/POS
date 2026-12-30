/** The demo's copy of the Django API. Same rules, but the data stays in this browser. */
const KEY = 'pos.demo.v1';
const DAY = 86400000;

const STOCK = [
  // name, category, price, cost, quantity, low stock level
  ['Milk 500ml', 'Dairy', 60, 52, 24, 10], ['Yoghurt 250ml', 'Dairy', 75, 62, 9, 6],
  ['Eggs, tray of 30', 'Dairy', 480, 430, 7, 3], ['Bread 400g', 'Bakery', 65, 57, 14, 8],
  ['Mandazi, pack of 6', 'Bakery', 60, 40, 5, 5], ['Sugar 1kg', 'Dry goods', 170, 150, 32, 10],
  ['Maize flour 2kg', 'Dry goods', 185, 162, 26, 10], ['Wheat flour 2kg', 'Dry goods', 210, 186, 18, 8],
  ['Rice 1kg', 'Dry goods', 190, 160, 21, 8], ['Tea leaves 100g', 'Dry goods', 95, 78, 12, 5],
  ['Salt 500g', 'Dry goods', 30, 22, 16, 5], ['Cooking oil 1L', 'Dry goods', 320, 285, 4, 6],
  ['Bar soap 800g', 'Household', 190, 165, 13, 5], ['Washing powder 500g', 'Household', 150, 128, 10, 5],
  ['Matches', 'Household', 10, 6, 60, 20], ['Tissue, pack of 4', 'Household', 140, 112, 3, 4],
];
const CUSTOMERS = [['Amina W.', '0700 000 001'], ['Brian O.', '0700 000 002'], ['Grace N.', ''], ['Kevin M.', '0700 000 004']];
// [days ago, hour, payment, customer, [[item, quantity], ...]]
const SALES = [
  [6, 9, 'CASH', null, [[1, 4], [4, 2]]], [6, 17, 'CASH', null, [[7, 2], [12, 1], [6, 1]]],
  [5, 10, 'CREDIT', 1, [[7, 1], [6, 2], [12, 1]]], [5, 18, 'CASH', null, [[13, 1], [15, 3]]],
  [4, 8, 'CASH', null, [[4, 3], [1, 3], [10, 1]]], [4, 13, 'CASH', null, [[3, 1], [9, 2]]], [4, 19, 'CASH', null, [[8, 1], [6, 1]]],
  [3, 11, 'CREDIT', 2, [[3, 1], [1, 2]]], [3, 16, 'CASH', null, [[14, 1], [16, 1]]],
  [2, 9, 'CASH', null, [[4, 2], [1, 2], [2, 2]]], [2, 18, 'CASH', null, [[7, 3], [12, 2], [11, 1]]],
  [1, 10, 'CASH', null, [[9, 3], [6, 2]]], [1, 15, 'CREDIT', 4, [[13, 2], [16, 1]]], [1, 19, 'CASH', null, [[3, 2], [4, 2]]],
  [0, 0, 'CASH', null, [[1, 2], [4, 1], [5, 1]]], [0, 0, 'CASH', null, [[12, 1], [7, 1]]],
];

function seed() {
  const items = STOCK.map(([name, category, price, cost_price, quantity, low_stock_level], i) => ({
    id: i + 1, name, sku: null, category, price, cost_price, quantity, low_stock_level,
  }));
  const customers = CUSTOMERS.map(([name, phone], i) => ({ id: i + 1, name, phone }));
  const sales = [];
  const credits = [];
  SALES.forEach(([ago, hour, payment_type, customer, lines], i) => {
    const when = new Date(Date.now() - ago * DAY);
    if (ago) when.setHours(hour, 12, 0, 0);
    else when.setTime(Math.max(new Date().setHours(0, 1, 0, 0), Date.now() - (SALES.length - i) * 35 * 60000));
    sales.push(record({ items, customers, sales, credits }, { payment_type, customer, lines, date: when.toISOString() }));
  });
  pay(credits[0], 200, new Date(Date.now() - 2 * DAY).toISOString());
  pay(credits[1], credits[1].amount_owed, new Date(Date.now() - DAY).toISOString());
  return { items, customers, sales, credits };
}

function record(db, { payment_type, customer, lines, date }) {
  const id = db.sales.length + 1;
  const sale_items = lines.map(([itemId, quantity]) => {
    const item = db.items.find((it) => it.id === itemId);
    return { item: itemId, name: item.name, quantity, price: item.price, cost_price: item.cost_price };
  });
  const total = sale_items.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const buyer = db.customers.find((c) => c.id === customer) || null;
  if (payment_type === 'CREDIT') {
    db.credits.push({ id: db.credits.length + 1, customer: { ...buyer }, sale: id, date, amount_owed: total, amount_paid: 0, balance: total, cleared: false, payments: [] });
  }
  return {
    id, date, total, payment_type, customer, customer_name: buyer?.name ?? null, sale_items,
    total_profit: sale_items.reduce((sum, l) => sum + (l.price - l.cost_price) * l.quantity, 0),
  };
}

function pay(credit, amount, date) {
  credit.payments.push({ id: credit.payments.length + 1, amount, date });
  credit.amount_paid += amount;
  credit.balance = credit.amount_owed - credit.amount_paid;
  credit.cleared = credit.balance <= 0;
}

const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
};
let db = null;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* private window: keep it in memory */ } };
export function resetDemo() { db = seed(); save(); }

const fail = (message) => { throw new Error(message); };
const byName = (a, b) => a.name.localeCompare(b.name);
const newest = (a, b) => b.date.localeCompare(a.date) || b.id - a.id;
const nextId = (rows) => Math.max(0, ...rows.map((r) => r.id)) + 1;
const localDay = (date) => new Date(date).toLocaleDateString('en-CA');

function cleanItem(data, id) {
  const name = (data.name || '').trim() || fail('Give the item a name.');
  if (db.items.some((it) => it.id !== id && it.name.toLowerCase() === name.toLowerCase())) fail(`${name} is already in stock. Edit it instead.`);
  const numbers = Object.fromEntries(['price', 'cost_price', 'quantity', 'low_stock_level'].map((key) => [key, Number(data[key]) || 0]));
  if (Object.values(numbers).some((n) => n < 0)) fail("Numbers can't be below 0.");
  return { name, sku: null, category: (data.category || '').trim(), ...numbers };
}

const routes = {
  'GET items': () => [...db.items].sort(byName),
  'POST items': (_, data) => { const item = { id: nextId(db.items), ...cleanItem(data) }; db.items.push(item); return item; },
  'PUT items': (id, data) => Object.assign(db.items.find((it) => it.id === id) || fail('That item is gone.'), cleanItem(data, id)),
  'DELETE items': (id) => {
    const item = db.items.find((it) => it.id === id) || fail('That item is gone.');
    if (db.sales.some((s) => s.sale_items.some((l) => l.item === id))) fail(`${item.name} has been sold before, so it stays in your records. Set its quantity to 0 instead.`);
    db.items = db.items.filter((it) => it.id !== id);
  },
  'GET customers': () => [...db.customers].sort(byName),
  'POST customers': (_, data) => {
    const customer = { id: nextId(db.customers), name: data.name.trim() || fail('Give the customer a name.'), phone: (data.phone || '').trim() };
    db.customers.push(customer);
    return customer;
  },
  'GET sales': () => [...db.sales].sort(newest),
  'POST sales': (_, data) => {
    if (!data.sale_items?.length) fail('Add at least one item.');
    if (data.payment_type === 'CREDIT' && !data.customer) fail('Choose the customer who is buying on credit.');
    const lines = data.sale_items.map((l) => [db.items.find((it) => it.id === l.item) || fail('That item is gone.'), l.quantity]);
    const short = lines.filter(([item, quantity]) => item.quantity < quantity);
    if (short.length) fail(`Not enough stock. ${short.map(([item]) => `${item.name}: ${item.quantity} left`).join(', ')}.`);
    lines.forEach(([item, quantity]) => { item.quantity -= quantity; });
    const sale = record(db, { ...data, lines: lines.map(([item, quantity]) => [item.id, quantity]), date: new Date().toISOString() });
    db.sales.push(sale);
    return sale;
  },
  'GET credits': () => [...db.credits].sort(newest),
  'POST credits': (id, { amount }) => {
    const credit = db.credits.find((c) => c.id === id);
    if (!(amount >= 1)) fail('Enter at least 1 shilling.');
    if (amount > credit.balance) fail(`They only owe ${credit.balance}.`);
    pay(credit, amount, new Date().toISOString());
    return credit;
  },
  'GET reports': () => {
    const days = [6, 5, 4, 3, 2, 1, 0].map((ago) => {
      const day = localDay(Date.now() - ago * DAY);
      const sales = db.sales.filter((s) => localDay(s.date) === day);
      const sum = (key) => sales.reduce((total, s) => total + s[key], 0);
      return { day, total: sum('total'), profit: sum('total_profit'), sales: sales.length };
    });
    return {
      today: days[6], days,
      credit_outstanding: db.credits.reduce((sum, c) => sum + c.balance, 0),
      items: db.items.length,
      low_stock: db.items.filter((it) => it.quantity <= it.low_stock_level).length,
      customers: db.customers.length,
    };
  },
};

export async function demoRequest(method, path, data) {
  if (!db) { db = load(); if (!db) resetDemo(); }
  const [resource, id] = path.split('/');
  const result = routes[`${method} ${resource}`](Number(id), data);
  save();
  return result === undefined ? null : structuredClone(result);
}
