const request = require('supertest');
const app = require('../app');
const {
  connect,
  clearDb,
  disconnect,
  dateOffset,
  createClient,
  createInvoice,
} = require('./helpers');

beforeAll(connect);
beforeEach(clearDb);
afterAll(disconnect);

describe('Dashboard API', () => {
  test('returns zero totals when there are no invoices', async () => {
    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      pending: { total: 0, count: 0 },
      overdue: { total: 0, count: 0 },
      collected: { total: 0, count: 0 },
    });
  });

  test('totals pending, overdue and collected amounts', async () => {
    const client = await createClient();
    await createInvoice(client._id, { invoiceNumber: 'INV-101', amount: 5000 });
    await createInvoice(client._id, {
      invoiceNumber: 'INV-102',
      amount: 3000,
      issueDate: dateOffset(-40),
      dueDate: dateOffset(-10),
    });
    const toPay = await createInvoice(client._id, { invoiceNumber: 'INV-103', amount: 2000 });
    await request(app).patch(`/api/invoices/${toPay.body._id}/pay`);

    const res = await request(app).get('/api/dashboard');
    expect(res.body).toEqual({
      pending: { total: 5000, count: 1 },
      overdue: { total: 3000, count: 1 },
      collected: { total: 2000, count: 1 },
    });
  });
});

describe('Reminder API', () => {
  let client;
  let overdue;

  beforeEach(async () => {
    client = await createClient();
    const res = await createInvoice(client._id, {
      invoiceNumber: 'INV-102',
      amount: 3000,
      issueDate: dateOffset(-40),
      dueDate: dateOffset(-10),
    });
    overdue = res.body;
  });

  test('generates a friendly reminder for an overdue invoice', async () => {
    const res = await request(app).get(`/api/invoices/${overdue._id}/reminder`);
    expect(res.status).toBe(200);
    expect(res.body.daysOverdue).toBe(10);
    expect(res.body.message).toContain('Acme Ltd');
    expect(res.body.message).toContain('3000.00');
  });

  test('generates a firmer message when asked', async () => {
    const res = await request(app).get(`/api/invoices/${overdue._id}/reminder?tone=firm`);
    expect(res.status).toBe(200);
    expect(res.body.message).toContain('Dear Acme Ltd');
  });

  test('refuses a reminder for an invoice that is not overdue', async () => {
    const pending = await createInvoice(client._id, { invoiceNumber: 'INV-NEW' });
    const res = await request(app).get(`/api/invoices/${pending.body._id}/reminder`);
    expect(res.status).toBe(400);
  });

  test('rejects an unknown tone', async () => {
    const res = await request(app).get(`/api/invoices/${overdue._id}/reminder?tone=rude`);
    expect(res.status).toBe(400);
  });
});