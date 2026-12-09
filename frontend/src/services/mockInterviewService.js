import api from './api';

export const startMockInterview = async ({ file, analysisId, jobDescription, position, mode }) => {
  if (analysisId) {
    const { data } = await api.post('/mock-interview/start', {
      analysisId,
      jobDescription: jobDescription || '',
      position,
      mode,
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

  const { data } = await api.post('/mock-interview/start', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
};

export const submitMockStep = async (
  sessionId,
  { questionNo, answerMode = 'text', answerText = '', timedOut = false, skipped = false }
) => {
  const { data } = await api.post(`/mock-interview/${sessionId}/next`, {
    questionNo,
    answerMode,
    answerText,
    timedOut,
    skipped,
  });
  return data.data;
};
