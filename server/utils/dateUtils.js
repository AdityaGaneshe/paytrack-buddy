// Start of today in UTC; an invoice is overdue if its due date is before this
const startOfTodayUTC = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

module.exports = { startOfTodayUTC };