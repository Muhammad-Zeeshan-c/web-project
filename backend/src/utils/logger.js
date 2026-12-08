/**
 * Minimal structured logger.
 * Never log CVs, answers, ID tokens, or API keys — only event names, IDs, and safe metadata.
 */
export const logger = {
  info(event, meta = {}) {
    console.log(JSON.stringify({ level: 'info', event, ts: new Date().toISOString(), ...meta }));
  },
  warn(event, meta = {}) {
    console.warn(JSON.stringify({ level: 'warn', event, ts: new Date().toISOString(), ...meta }));
  },
  error(event, meta = {}) {
    console.error(JSON.stringify({ level: 'error', event, ts: new Date().toISOString(), ...meta }));
  },
};
