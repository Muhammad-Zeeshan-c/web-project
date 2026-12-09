export const TOKEN_COSTS = Object.freeze({
  SIGNUP_BONUS: 1000,
  ANALYSIS_COST: 50,
  INTERVIEW_QUESTION_COST: 10,
  COVER_LETTER_COST: 25,
});

export const INTERVIEW_LIMITS = Object.freeze({
  MIN_QUESTIONS: 3,
  MAX_QUESTIONS: 20,
  MOCK_MAX_QUESTIONS: 20,
});

export const INTERVIEW_MODES = Object.freeze(['technical', 'hr', 'both']);
export const ANSWER_MODES = Object.freeze(['text', 'voice']);

export const UPLOAD_LIMITS = Object.freeze({
  MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024, // 5 MB
  MIN_EXTRACTED_TEXT_CHARS: 80,
  MAX_CV_TEXT_CHARS: 14000,
  MAX_JD_TEXT_CHARS: 6000,
  MAX_ANSWER_TEXT_CHARS: 5000,
});

export const MEMORY_LIMITS = Object.freeze({
  MAX_ASKED_QUESTIONS: 200,
  PROMPT_EXCLUDED_QUESTIONS: 40,
});
