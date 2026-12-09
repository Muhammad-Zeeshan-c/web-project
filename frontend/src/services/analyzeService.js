import api from './api';

export const uploadAndAnalyze = async (file, jobDescription = '') => {
  const formData = new FormData();
  formData.append('cv', file);
  if (jobDescription.trim()) {
    formData.append('jobDescription', jobDescription.trim());
  }

  const { data } = await api.post('/analyze', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
};

export const getAnalysisById = async (analysisId) => {
  const { data } = await api.get(`/analyze/${analysisId}`);
  return data.data.analysis;
};

export const listAnalyses = async () => {
  const { data } = await api.get('/analyze');
  return data.data.analyses;
};

export const deleteAnalysis = async (analysisId) => {
  const { data } = await api.delete(`/analyze/${analysisId}`);
  return data.data;
};

export const generateCoverLetter = async (analysisId, payload) => {
  const { data } = await api.post(`/analyze/${analysisId}/cover-letter`, payload);
  return data.data;
};
