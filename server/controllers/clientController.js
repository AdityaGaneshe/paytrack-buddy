const Client = require('../models/Client');
const Invoice = require('../models/Invoice');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middleware/asyncHandler');
const { runExclusive } = require('../utils/mutex');

// GET /api/clients
const getClients = asyncHandler(async (req, res) => {
  const clients = await Client.find().sort({ name: 1 });
  res.json(clients);
});

// GET /api/clients/:id
const getClientById = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id);
  if (!client) throw new AppError('Client not found', 404);
  res.json(client);
});

// POST /api/clients
const createClient = asyncHandler(async (req, res) => {
  const { name, email, phone } = req.body;
  const client = await Client.create({ name, email, phone });
  res.status(201).json(client);
});

// PUT /api/clients/:id
const updateClient = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id);
  if (!client) throw new AppError('Client not found', 404);

  ['name', 'email', 'phone'].forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      client.set(field, req.body[field]);
    }
  });
  await client.save(); // save() runs the schema validators
  res.json(client);
});

// DELETE /api/clients/:id
const deleteClient = asyncHandler(async (req, res) => {
  await runExclusive(async () => {
    const client = await Client.findById(req.params.id);
    if (!client) throw new AppError('Client not found', 404);

    const invoiceCount = await Invoice.countDocuments({ client: client._id });
    if (invoiceCount > 0) {
      throw new AppError('Cannot delete a client who has invoices', 409);
    }

    await client.deleteOne();
  });
  res.json({ message: 'Client deleted' });
});

module.exports = { getClients, getClientById, createClient, updateClient, deleteClient };