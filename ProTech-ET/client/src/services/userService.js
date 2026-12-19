import api from './api';

export const getProfile = () => api.get('/users/profile');

export const updateProfile = (data) => api.put('/users/profile', data);

export const updatePassword = (data) => api.put('/users/password', data);

export const uploadAvatar = (formData) =>
  api.put('/users/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

export const deleteAccount = () => api.delete('/users/account');
