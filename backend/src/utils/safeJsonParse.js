/**
 * Safely parse JSON from an AI model response, stripping markdown code fences if present.
 * @param {string} raw
 * @returns {{ ok: true, data: any } | { ok: false, error: string }}
 */
export const safeJsonParse = (raw) => {
  if (typeof raw !== 'string' || !raw.trim()) {
    return { ok: false, error: 'Empty model response' };
  }

  let cleaned = raw.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }

  try {
    return { ok: true, data: JSON.parse(cleaned) };
  } catch {
    // Fallback: extract outermost {...} or [...]
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return { ok: true, data: JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }
    return { ok: false, error: 'Invalid JSON structure' };
  }
};
