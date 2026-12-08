import { ApiError } from '../utils/ApiError.js';

/**
 * Validates `req[source]` against a Zod schema, rejecting unknown fields and
 * replacing `req[source]` with the parsed/sanitized value.
 * @param {import('zod').ZodSchema} schema
 * @param {'body' | 'params' | 'query'} [source='body']
 */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const first = result.error.issues[0];
    const message = first ? `${first.path.join('.') || source}: ${first.message}` : 'Invalid request data';
    return next(new ApiError(400, message));
  }
  req[source] = result.data;
  return next();
};
