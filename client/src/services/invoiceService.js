import api from './api';

export const getInvoices = (params) =>
  api.get('/invoices', { params }).then((res) => res.data);
export const createInvoice = (data) => api.post('/invoices', data).then((res) => res.data);
export const updateInvoice = (id, data) =>
  api.put(`/invoices/${id}`, data).then((res) => res.data);
export const markInvoicePaid = (id) =>
  api.patch(`/invoices/${id}/pay`).then((res) => res.data);
export const getReminder = (id, tone) =>
  api.get(`/invoices/${id}/reminder`, { params: { tone } }).then((res) => res.data);
export const deleteInvoice = (id) => api.delete(`/invoices/${id}`).then((res) => res.data);