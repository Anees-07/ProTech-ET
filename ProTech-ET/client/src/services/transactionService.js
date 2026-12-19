import api from './api';

export const getSummary = (month, year) =>
  api.get('/transactions/summary', { params: { month, year } });

export const getTransactions = (params) =>
  api.get('/transactions', { params });

export const getTransactionById = (id) =>
  api.get(`/transactions/${id}`);

export const createTransaction = (data) =>
  api.post('/transactions', data);

export const updateTransaction = (id, data) =>
  api.put(`/transactions/${id}`, data);

export const deleteTransaction = (id) =>
  api.delete(`/transactions/${id}`);
