const TONES = ['friendly', 'firm'];

const formatDate = (date) =>
  date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

const buildReminder = ({ tone, clientName, invoiceNumber, amount, dueDate, daysOverdue }) => {
  const days = daysOverdue === 1 ? '1 day' : `${daysOverdue} days`;
  const amountText = amount.toFixed(2);
  const due = formatDate(dueDate);

  if (tone === 'firm') {
    return `Dear ${clientName},

Invoice ${invoiceNumber} for ${amountText} was due on ${due} and is now ${days} overdue. Please arrange payment at the earliest and confirm once it is done.

If payment has already been made, kindly share the transaction details so I can update my records.

Regards`;
  }

  return `Hi ${clientName},

I hope you're doing well. This is a gentle reminder that invoice ${invoiceNumber} for ${amountText}, due on ${due}, is now ${days} overdue.

Could you please let me know when I can expect the payment? If you've already paid, please ignore this message.

Thank you!`;
};

module.exports = { TONES, buildReminder };