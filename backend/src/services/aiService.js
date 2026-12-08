import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { safeJsonParse } from '../utils/safeJsonParse.js';
import { logger } from '../utils/logger.js';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const FALLBACK_FREE_MODEL = 'openrouter/free';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Low-level OpenRouter chat completion call with timeout, retry, and automatic free-model fallback.
 */
export const requestChatCompletion = async ({
  messages,
  temperature = 0.2,
  maxTokens = 6000,
  model = env.openrouterModel,
}) => {
  const modelsToTry =
    model && model !== FALLBACK_FREE_MODEL ? [model, FALLBACK_FREE_MODEL] : [model || FALLBACK_FREE_MODEL];
  let lastError;

  for (let mIdx = 0; mIdx < modelsToTry.length; mIdx += 1) {
    const activeModel = modelsToTry[mIdx];

    for (let attempt = 1; attempt <= 2; attempt += 1) {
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
            model: activeModel,
            messages,
            temperature,
            max_tokens: maxTokens,
            ...(activeModel.includes('nemotron') ? { reasoning: { effort: 'low' } } : {}),
          }),
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (!response.ok) {
          const status = response.status;
          const errBody = await response.text().catch(() => '');
          logger.warn('openrouter_http_error', {
            model: activeModel,
            attempt,
            status,
            body: errBody.slice(0, 300),
          });
          if (status === 429 || status >= 500) {
            lastError = new ApiError(502, 'AI provider is temporarily busy. Please try again.');
            if (attempt < 2) {
              await sleep(1000);
              continue;
            }
            break; // Move to fallback model
          }
          throw new ApiError(502, 'AI provider is temporarily unavailable. Please try again.');
        }

        const payload = await response.json();
        const message = payload?.choices?.[0]?.message;
        const content = message?.content || message?.reasoning;
        if (!content || typeof content !== 'string') {
          logger.warn('openrouter_empty_content', {
            model: activeModel,
            attempt,
            finishReason: payload?.choices?.[0]?.finish_reason,
          });
          lastError = new ApiError(502, 'AI provider returned an empty response.');
          continue;
        }
        return content;
      } catch (err) {
        clearTimeout(timer);
        lastError = err;
        if (err.name === 'AbortError') {
          lastError = new ApiError(504, 'AI request timed out. Please try again.');
        }
        if (err instanceof ApiError && err.statusCode < 500) {
          throw err;
        }
        if (attempt < 2) {
          await sleep(1000);
        }
      }
    }
  }

  logger.error('openrouter_call_failed', { message: lastError?.message });
  throw lastError instanceof ApiError
    ? lastError
    : new ApiError(502, 'Failed to communicate with AI provider.');
};

/**
 * Calls OpenRouter expecting strict JSON matching `schema`.
 * Retries once (with fallback free router if needed) if JSON parsing or Zod schema validation fails.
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
    const model = attempt === 1 ? env.openrouterModel : FALLBACK_FREE_MODEL;
    const raw = await requestChatCompletion({ messages, temperature, maxTokens, model });
    const parsed = safeJsonParse(raw);

    if (parsed.ok) {
      const validated = schema.safeParse(parsed.data);
      if (validated.success) {
        return validated.data;
      }
      logger.warn('ai_schema_validation_failed', {
        attempt,
        model,
        issues: validated.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`),
      });
    } else {
      logger.warn('ai_json_parse_failed', { attempt, model, error: parsed.error });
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

  throw new ApiError(502, 'AI returned an invalid response format. No tokens were charged.');
};
