import api from './api';

export const syncSession = async () => {
  const { data } = await api.post('/auth/session');
  return data.data;
};

export const fetchMe = async () => {
  const { data } = await api.get('/user/me');
  return data.data.user;
};

export const fetchCostConfig = async () => {
  const { data } = await api.get('/config/costs');
  return data.data;
};

export const deleteMyAccountData = async () => {
  const { data } = await api.delete('/user/me/data');
  return data.data;
};
