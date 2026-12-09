import api from './api';

export const fetchJobs = async () => {
  const { data } = await api.get('/jobs');
  return data.data;
};

export const createJob = async (payload) => {
  const { data } = await api.post('/jobs', payload);
  return data.data.job;
};

export const updateJob = async (id, payload) => {
  const { data } = await api.patch(`/jobs/${id}`, payload);
  return data.data.job;
};

export const deleteJob = async (id) => {
  const { data } = await api.delete(`/jobs/${id}`);
  return data.data;
};
