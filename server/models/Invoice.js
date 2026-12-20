const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
      required: [true, 'Client is required'],
    },
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    issueDate: {
      type: Date,
      required: [true, 'Issue date is required'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
      validate: {
        validator: function (value) {
          return value >= this.issueDate;
        },
        message: 'Due date cannot be before issue date',
      },
    },
    status: {
      type: String,
      enum: ['pending', 'paid'],
      default: 'pending',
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

// Overdue is calculated on read, not stored, so it never goes stale
invoiceSchema.virtual('displayStatus').get(function () {
  if (this.status === 'paid') return 'paid';
  return this.dueDate < new Date() ? 'overdue' : 'pending';
});

module.exports = mongoose.model('Invoice', invoiceSchema);