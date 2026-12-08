import api from './api';

export const fetchHistory = async ({ page = 1, limit = 10, type = 'all' } = {}) => {
  const { data } = await api.get('/history', {
    params: { page, limit, type },
  });
  return data.data;
};
