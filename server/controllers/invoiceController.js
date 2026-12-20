const Invoice = require('../models/Invoice');
const Client = require('../models/Client');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middleware/asyncHandler');

// Start of today in UTC; used to decide what counts as overdue
const startOfTodayUTC = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

const ensureClientExists = async (clientId) => {
  const client = await Client.findById(clientId);
  if (!client) throw new AppError('Client not found', 404);
};

// GET /api/invoices?status=pending|paid|overdue&client=<id>
const getInvoices = asyncHandler(async (req, res) => {
  const { status, client } = req.query;
  const filter = {};

  if (client) {
    if (typeof client !== 'string') throw new AppError('Invalid client filter', 400);
    filter.client = client;
  }

  if (status) {
    if (status === 'paid') {
      filter.status = 'paid';
    } else if (status === 'pending') {
      filter.status = 'pending';
      filter.dueDate = { $gte: startOfTodayUTC() };
    } else if (status === 'overdue') {
      filter.status = 'pending';
      filter.dueDate = { $lt: startOfTodayUTC() };
    } else {
      throw new AppError('Status must be pending, paid or overdue', 400);
    }
  }

  const invoices = await Invoice.find(filter)
    .populate('client', 'name email')
    .sort({ dueDate: 1 });
  res.json(invoices);
});

// GET /api/invoices/:id
const getInvoiceById = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id).populate('client', 'name email');
  if (!invoice) throw new AppError('Invoice not found', 404);
  res.json(invoice);
});

// POST /api/invoices
const createInvoice = asyncHandler(async (req, res) => {
  const { client, invoiceNumber, amount, issueDate, dueDate, notes } = req.body;

  if (client) await ensureClientExists(client);

  const invoice = await Invoice.create({
    client,
    invoiceNumber,
    amount,
    issueDate,
    dueDate,
    notes,
  });
  await invoice.populate('client', 'name email');
  res.status(201).json(invoice);
});

// PUT /api/invoices/:id
const updateInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) throw new AppError('Invoice not found', 404);

  const { client, invoiceNumber, amount, issueDate, dueDate, notes } = req.body;

  if (client) await ensureClientExists(client);

  invoice.set({ client, invoiceNumber, amount, issueDate, dueDate, notes });
  await invoice.save(); // save() runs validators and the pre-validate hook
  await invoice.populate('client', 'name email');
  res.json(invoice);
});

// PATCH /api/invoices/:id/pay
const markAsPaid = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) throw new AppError('Invoice not found', 404);
  if (invoice.status === 'paid') throw new AppError('Invoice is already paid', 400);

  invoice.status = 'paid'; // the hook fills in paidDate
  await invoice.save();
  await invoice.populate('client', 'name email');
  res.json(invoice);
});

// DELETE /api/invoices/:id
const deleteInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id);
  if (!invoice) throw new AppError('Invoice not found', 404);

  await invoice.deleteOne();
  res.json({ message: 'Invoice deleted' });
});

module.exports = {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  markAsPaid,
  deleteInvoice,
};