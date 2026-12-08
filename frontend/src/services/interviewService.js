import api from './api';

export const startInterview = async ({ file, analysisId, jobDescription, position, mode, count }) => {
  if (analysisId) {
    const { data } = await api.post('/interview/start', {
      analysisId,
      jobDescription: jobDescription || '',
      position,
      mode,
      count,
    });
    return data.data;
  }

  const formData = new FormData();
  formData.append('cv', file);
  if (jobDescription?.trim()) {
    formData.append('jobDescription', jobDescription.trim());
  }
  formData.append('position', position);
  formData.append('mode', mode);
  formData.append('count', String(count));

  const { data } = await api.post('/interview/start', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
};

export const getInterviewSession = async (sessionId) => {
  const { data } = await api.get(`/interview/${sessionId}`);
  return data.data.session;
};

export const submitQuestionAnswer = async (sessionId, { questionNo, answerMode, answerText }) => {
  const { data } = await api.post(`/interview/${sessionId}/answer`, {
    questionNo,
    answerMode,
    answerText,
  });
  return data.data;
};

export const skipInterviewQuestion = async (sessionId, questionNo) => {
  const { data } = await api.post(`/interview/${sessionId}/skip`, { questionNo });
  return data.data;
};

export const finishInterviewSession = async (sessionId) => {
  const { data } = await api.post(`/interview/${sessionId}/finish`);
  return data.data.session;
};
