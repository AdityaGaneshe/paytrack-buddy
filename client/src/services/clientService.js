import api from './api';

export const getClients = () => api.get('/clients').then((res) => res.data);
export const createClient = (data) => api.post('/clients', data).then((res) => res.data);
export const updateClient = (id, data) =>
  api.put(`/clients/${id}`, data).then((res) => res.data);
export const deleteClient = (id) => api.delete(`/clients/${id}`).then((res) => res.data);