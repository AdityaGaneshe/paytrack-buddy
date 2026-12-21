const Invoice = require('../models/Invoice');
const Client = require('../models/Client');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middleware/asyncHandler');
const { startOfTodayUTC } = require('../utils/dateUtils');
const { TONES, buildReminder } = require('../utils/reminder');
const { runExclusive } = require('../utils/mutex');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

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

  const invoice = await runExclusive(async () => {
    if (client) await ensureClientExists(client);

    return Invoice.create({
      client,
      invoiceNumber,
      amount,
      issueDate,
      dueDate,
      notes,
    });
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

  const updates = { client, invoiceNumber, amount, issueDate, dueDate, notes };
  Object.entries(updates).forEach(([field, value]) => {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      invoice.set(field, value);
    }
  });
  await invoice.save(); // save() runs validators and the pre-validate hook
  await invoice.populate('client', 'name email');
  res.json(invoice);
});

// PATCH /api/invoices/:id/pay
const markAsPaid = asyncHandler(async (req, res) => {
  let invoice = await Invoice.findOneAndUpdate(
    { _id: req.params.id, status: 'pending' },
    { $set: { status: 'paid', paidDate: new Date() } },
    { returnDocument: 'after', runValidators: true }
  );

  if (!invoice) {
    const existing = await Invoice.findById(req.params.id);
    if (!existing) throw new AppError('Invoice not found', 404);
    throw new AppError('Invoice is already paid', 400);
  }

  await invoice.populate('client', 'name email');
  res.json(invoice);
});

// GET /api/invoices/:id/reminder?tone=friendly|firm
const getReminder = asyncHandler(async (req, res) => {
  const tone = req.query.tone || 'friendly';
  if (!TONES.includes(tone)) throw new AppError('Tone must be friendly or firm', 400);

  const invoice = await Invoice.findById(req.params.id).populate('client', 'name');
  if (!invoice) throw new AppError('Invoice not found', 404);
  if (invoice.displayStatus !== 'overdue') {
    throw new AppError('Reminders can only be generated for overdue invoices', 400);
  }

  const due = invoice.dueDate;
  const dueDay = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  const daysOverdue = Math.max(
    1,
    Math.floor((startOfTodayUTC().getTime() - dueDay) / MS_PER_DAY)
  );

  const message = buildReminder({
    tone,
    clientName: invoice.client?.name ?? 'there',
    invoiceNumber: invoice.invoiceNumber,
    amount: invoice.amount,
    dueDate: invoice.dueDate,
    daysOverdue,
  });

  res.json({ invoiceNumber: invoice.invoiceNumber, daysOverdue, tone, message });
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
  getReminder,
  deleteInvoice,
};