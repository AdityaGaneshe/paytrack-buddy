// Dates come from the API as UTC ISO strings, so format them in UTC
export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const formatMoney = (value) =>
  Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// "2026-12-15T00:00:00.000Z" -> "2026-12-15", the format date inputs need
export const toDateInput = (value) => (value ? value.slice(0, 10) : '');