require('dotenv').config();
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');

// Tests use their own database, so your real data is never touched
const TEST_DB = 'paytrack_test';

const connect = async () => {
  await mongoose.connect(process.env.MONGO_URI, { dbName: TEST_DB });
  if (mongoose.connection.name !== TEST_DB) {
    throw new Error(`Refusing to run tests on database "${mongoose.connection.name}"`);
  }
  // Make sure unique indexes exist before any test runs
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
};

const clearDb = async () => {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
};

const disconnect = async () => {
  await mongoose.connection.close();
};

// Dates relative to today (UTC), so tests don't break as time passes
const dateOffset = (days) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const createClient = async (overrides = {}) => {
  const res = await request(app)
    .post('/api/clients')
    .send({ name: 'Acme Ltd', email: 'acme@example.com', phone: '9876543210', ...overrides });
  return res.body;
};

const invoiceBody = (clientId, overrides = {}) => ({
  client: clientId,
  invoiceNumber: 'INV-001',
  amount: 5000,
  issueDate: dateOffset(-5),
  dueDate: dateOffset(30),
  ...overrides,
});

const createInvoice = (clientId, overrides = {}) =>
  request(app).post('/api/invoices').send(invoiceBody(clientId, overrides));

module.exports = {
  connect,
  clearDb,
  disconnect,
  dateOffset,
  createClient,
  invoiceBody,
  createInvoice,
};