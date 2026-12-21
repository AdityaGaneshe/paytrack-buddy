const request = require('supertest');
const app = require('../app');
const { connect, clearDb, disconnect, createClient, createInvoice } = require('./helpers');

beforeAll(connect);
beforeEach(clearDb);
afterAll(disconnect);

describe('Client API', () => {
  test('creates a client and lowercases the email', async () => {
    const res = await request(app)
      .post('/api/clients')
      .send({ name: 'Acme Ltd', email: 'Acme@Example.com' });
    expect(res.status).toBe(201);
    expect(res.body.email).toBe('acme@example.com');
  });

  test('rejects a client without a name', async () => {
    const res = await request(app).post('/api/clients').send({ email: 'x@example.com' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toContain('Name is required');
  });

  test('rejects an invalid email', async () => {
    const res = await request(app)
      .post('/api/clients')
      .send({ name: 'Bob', email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toContain('Please enter a valid email');
  });

  test('rejects a duplicate email with 409', async () => {
    await createClient();
    const res = await request(app)
      .post('/api/clients')
      .send({ name: 'Other', email: 'acme@example.com' });
    expect(res.status).toBe(409);
  });

  test('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/clients/abc');
    expect(res.status).toBe(400);
  });

  test('returns 404 for an id that does not exist', async () => {
    const res = await request(app).get('/api/clients/64b7f0f0f0f0f0f0f0f0f0f0');
    expect(res.status).toBe(404);
  });

  test('updates a client', async () => {
    const client = await createClient();
    const res = await request(app)
      .put(`/api/clients/${client._id}`)
      .send({ name: 'Acme Corp', email: 'acme@example.com' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Acme Corp');
  });

  test('supports a partial client update without clearing omitted fields', async () => {
    const client = await createClient();
    const res = await request(app)
      .put(`/api/clients/${client._id}`)
      .send({ name: 'Acme Corp' });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Acme Corp');
    expect(res.body.email).toBe('acme@example.com');
    expect(res.body.phone).toBe('9876543210');
  });

  test('deletes a client that has no invoices', async () => {
    const client = await createClient();
    const del = await request(app).delete(`/api/clients/${client._id}`);
    expect(del.status).toBe(200);
    const get = await request(app).get(`/api/clients/${client._id}`);
    expect(get.status).toBe(404);
  });

  test('blocks deleting a client who has invoices', async () => {
    const client = await createClient();
    await createInvoice(client._id);
    const res = await request(app).delete(`/api/clients/${client._id}`);
    expect(res.status).toBe(409);
  });

  test('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/clients')
      .set('Content-Type', 'application/json')
      .send('{"name":');
    expect(res.status).toBe(400);
  });

  test('returns 404 for an unknown route', async () => {
    const res = await request(app).get('/api/unknown-route');
    expect(res.status).toBe(404);
  });
});