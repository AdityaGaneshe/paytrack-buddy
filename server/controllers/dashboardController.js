const Invoice = require('../models/Invoice');
const asyncHandler = require('../middleware/asyncHandler');
const { startOfTodayUTC } = require('../utils/dateUtils');

const round2 = (n) => Math.round(n * 100) / 100;

// GET /api/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const today = startOfTodayUTC();

  // Label each invoice as paid, overdue or pending, then total each group
  const groups = await Invoice.aggregate([
    {
      $addFields: {
        bucket: {
          $cond: [
            { $eq: ['$status', 'paid'] },
            'paid',
            { $cond: [{ $lt: ['$dueDate', today] }, 'overdue', 'pending'] },
          ],
        },
      },
    },
    { $group: { _id: '$bucket', total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);

  const summary = {
    pending: { total: 0, count: 0 },
    overdue: { total: 0, count: 0 },
    collected: { total: 0, count: 0 },
  };

  groups.forEach(({ _id, total, count }) => {
    const key = _id === 'paid' ? 'collected' : _id;
    summary[key] = { total: round2(total), count };
  });

  res.json(summary);
});

module.exports = { getDashboard };