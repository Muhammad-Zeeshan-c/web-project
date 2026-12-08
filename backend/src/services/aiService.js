import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { safeJsonParse } from '../utils/safeJsonParse.js';
import { logger } from '../utils/logger.js';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Low-level OpenRouter chat completion call with timeout and transient retry/backoff.
 */
export const requestChatCompletion = async ({
  messages,
  temperature = 0.2,
  maxTokens = 6000,
}) => {
  const maxAttempts = 3;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.openrouterTimeoutMs);

    try {
      const response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.openrouterApiKey}`,
          'HTTP-Referer': env.frontendOrigin,
          'X-Title': 'Ace.IT',
        },
        body: JSON.stringify({
          model: env.openrouterModel,
          messages,
          temperature,
          max_tokens: maxTokens,
          reasoning: { effort: 'low' },
        }),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        const status = response.status;
        const errBody = await response.text().catch(() => '');
        logger.warn('openrouter_http_error', {
          attempt,
          status,
          body: errBody.slice(0, 300),
        });
        if ((status === 429 || status >= 500) && attempt < maxAttempts) {
          await sleep(1500 * attempt);
          continue;
        }
        throw new ApiError(502, 'AI provider is temporarily unavailable. Please try again.');
      }

      const payload = await response.json();
      const message = payload?.choices?.[0]?.message;
      const content = message?.content || message?.reasoning;
      if (!content || typeof content !== 'string') {
        logger.warn('openrouter_empty_content', {
          attempt,
          finishReason: payload?.choices?.[0]?.finish_reason,
        });
        if (attempt < maxAttempts) {
          await sleep(1000 * attempt);
          continue;
        }
        throw new ApiError(502, 'AI provider returned an empty response.');
      }
      return content;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (err.name === 'AbortError') {
        lastError = new ApiError(504, 'AI request timed out. Please try again.');
      }
      if (attempt < maxAttempts && !(err instanceof ApiError && err.statusCode < 500)) {
        await sleep(1500 * attempt);
        continue;
      }
      break;
    }
  }

  logger.error('openrouter_call_failed', { message: lastError?.message });
  throw lastError instanceof ApiError
    ? lastError
    : new ApiError(502, 'Failed to communicate with AI provider.');
};

/**
 * Calls OpenRouter expecting strict JSON matching `schema`.
 * Retries once if JSON parsing or Zod schema validation fails.
 */
export const callJsonCompletion = async ({
  systemPrompt,
  userPrompt,
  schema,
  temperature = 0.2,
  maxTokens = 6000,
}) => {
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const raw = await requestChatCompletion({ messages, temperature, maxTokens });
    const parsed = safeJsonParse(raw);

    if (parsed.ok) {
      const validated = schema.safeParse(parsed.data);
      if (validated.success) {
        return validated.data;
      }
      logger.warn('ai_schema_validation_failed', {
        attempt,
        issues: validated.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`),
      });
    } else {
      logger.warn('ai_json_parse_failed', { attempt, error: parsed.error });
    }

    if (attempt === 1) {
      messages.push({ role: 'assistant', content: raw.slice(0, 1500) });
      messages.push({
        role: 'user',
        content:
          'Your previous response was not valid JSON matching the exact schema requested. Return ONLY a single valid JSON object with no markdown, no code fences, and no extra commentary.',
      });
    }
  }

  throw new ApiError(502, 'AI returned an invalid response format. Your tokens have been refunded.');
};
