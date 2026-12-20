const request = require('supertest');
const app = require('../app');
const {
  connect,
  clearDb,
  disconnect,
  dateOffset,
  createClient,
  invoiceBody,
  createInvoice,
} = require('./helpers');

beforeAll(connect);
beforeEach(clearDb);
afterAll(disconnect);

describe('Invoice API', () => {
  let client;

  beforeEach(async () => {
    client = await createClient();
  });

  test('creates an invoice with a normalised number and pending status', async () => {
    const res = await createInvoice(client._id, { invoiceNumber: ' inv-001 ' });
    expect(res.status).toBe(201);
    expect(res.body.invoiceNumber).toBe('INV-001');
    expect(res.body.displayStatus).toBe('pending');
    expect(res.body.client.name).toBe('Acme Ltd');
  });

  test('rounds the amount to two decimals', async () => {
    const res = await createInvoice(client._id, { amount: 12.3456 });
    expect(res.status).toBe(201);
    expect(res.body.amount).toBe(12.35);
  });

  test('rejects an amount of zero', async () => {
    const res = await createInvoice(client._id, { amount: 0 });
    expect(res.status).toBe(400);
    expect(res.body.errors).toContain('Amount must be greater than 0');
  });

  test('rejects a due date before the issue date', async () => {
    const res = await createInvoice(client._id, {
      issueDate: dateOffset(-1),
      dueDate: dateOffset(-5),
    });
    expect(res.status).toBe(400);
    expect(res.body.errors).toContain('Due date cannot be before issue date');
  });

  test('rejects an update that moves the issue date after the due date', async () => {
    const created = await createInvoice(client._id);
    const res = await request(app)
      .put(`/api/invoices/${created.body._id}`)
      .send(invoiceBody(client._id, { issueDate: dateOffset(40), dueDate: dateOffset(30) }));
    expect(res.status).toBe(400);
    expect(res.body.errors).toContain('Due date cannot be before issue date');
  });

  test('rejects a duplicate invoice number, ignoring case', async () => {
    await createInvoice(client._id, { invoiceNumber: 'INV-001' });
    const res = await createInvoice(client._id, { invoiceNumber: 'inv-001' });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/invoiceNumber/);
  });

  test('rejects an invoice for a client that does not exist', async () => {
    const res = await createInvoice('64b7f0f0f0f0f0f0f0f0f0f0');
    expect(res.status).toBe(404);
  });

  test('flags overdue invoices and filters them', async () => {
    await createInvoice(client._id, {
      invoiceNumber: 'INV-OLD',
      issueDate: dateOffset(-40),
      dueDate: dateOffset(-10),
    });
    await createInvoice(client._id, { invoiceNumber: 'INV-NEW' });

    const overdue = await request(app).get('/api/invoices?status=overdue');
    expect(overdue.body).toHaveLength(1);
    expect(overdue.body[0].invoiceNumber).toBe('INV-OLD');
    expect(overdue.body[0].displayStatus).toBe('overdue');

    const pending = await request(app).get('/api/invoices?status=pending');
    expect(pending.body).toHaveLength(1);
    expect(pending.body[0].invoiceNumber).toBe('INV-NEW');
  });

  test('marks an invoice as paid and sets the paid date', async () => {
    const created = await createInvoice(client._id);
    const res = await request(app).patch(`/api/invoices/${created.body._id}/pay`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('paid');
    expect(res.body.displayStatus).toBe('paid');
    expect(res.body.paidDate).toBeDefined();
  });

  test('refuses to mark an invoice as paid twice', async () => {
    const created = await createInvoice(client._id);
    await request(app).patch(`/api/invoices/${created.body._id}/pay`);
    const res = await request(app).patch(`/api/invoices/${created.body._id}/pay`);
    expect(res.status).toBe(400);
  });

  test('rejects an unknown status filter', async () => {
    const res = await request(app).get('/api/invoices?status=xyz');
    expect(res.status).toBe(400);
  });

  test('deletes an invoice', async () => {
    const created = await createInvoice(client._id);
    const del = await request(app).delete(`/api/invoices/${created.body._id}`);
    expect(del.status).toBe(200);
    const get = await request(app).get(`/api/invoices/${created.body._id}`);
    expect(get.status).toBe(404);
  });
});