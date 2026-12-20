const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
      required: [true, 'Client is required'],
      index: true,
    },
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
      max: [10000000, 'Amount is too large'],
      set: (value) => {
        const number = Number(value);
        return Number.isNaN(number) ? value : Math.round(number * 100) / 100;
      },
    },
    issueDate: {
      type: Date,
      required: [true, 'Issue date is required'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'paid'],
      default: 'pending',
      index: true,
    },
    paidDate: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

// Runs on every save: date check, and keeps paidDate consistent with status
invoiceSchema.pre('validate', function () {
  if (this.issueDate && this.dueDate && this.dueDate < this.issueDate) {
    this.invalidate('dueDate', 'Due date cannot be before issue date');
  }
  if (this.status === 'paid' && !this.paidDate) {
    this.paidDate = new Date();
  }
  if (this.status === 'pending') {
    this.paidDate = undefined;
  }
});

// Overdue is calculated on read, not stored, so it never goes stale.
// An invoice is overdue only after the end of its due date (UTC).
invoiceSchema.virtual('displayStatus').get(function () {
  if (this.status === 'paid') return 'paid';
  const endOfDueDate = new Date(this.dueDate);
  endOfDueDate.setUTCHours(23, 59, 59, 999);
  return endOfDueDate < new Date() ? 'overdue' : 'pending';
});

module.exports = mongoose.model('Invoice', invoiceSchema);