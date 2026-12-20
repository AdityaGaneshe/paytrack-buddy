const express = require('express');
const {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  markAsPaid,
  getReminder,
  deleteInvoice,
} = require('../controllers/invoiceController');

const router = express.Router();

router.route('/').get(getInvoices).post(createInvoice);
router.route('/:id').get(getInvoiceById).put(updateInvoice).delete(deleteInvoice);
router.patch('/:id/pay', markAsPaid);
router.get('/:id/reminder', getReminder);

module.exports = router;