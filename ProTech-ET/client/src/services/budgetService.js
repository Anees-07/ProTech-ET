import api from './api';

export const getBudgets = (month, year) =>
  api.get('/budgets', { params: { month, year } });

export const createBudget = (data) =>
  api.post('/budgets', data);

export const updateBudget = (id, data) =>
  api.put(`/budgets/${id}`, data);

export const deleteBudget = (id) =>
  api.delete(`/budgets/${id}`);

export const getBudgetAlerts = (month, year) =>
  api.get('/budgets/alerts', { params: { month, year } });
