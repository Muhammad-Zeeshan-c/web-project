import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { UPLOAD_LIMITS } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Extracts and normalizes text from a PDF buffer.
 * Rejects scanned/empty PDFs before any token charge occurs.
 * @param {Buffer} buffer
 * @returns {Promise<string>}
 */
export const extractTextFromPdf = async (buffer) => {
  let parsed;
  try {
    parsed = await pdfParse(buffer);
  } catch {
    throw new ApiError(400, 'Unable to read this PDF file. Please ensure it is not corrupted or password-protected.');
  }

  const normalized = (parsed?.text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (normalized.length < UPLOAD_LIMITS.MIN_EXTRACTED_TEXT_CHARS) {
    throw new ApiError(
      400,
      'Could not extract enough readable text from this PDF. Scanned image PDFs are not supported—please upload a text-based PDF.'
    );
  }

  return normalized.slice(0, UPLOAD_LIMITS.MAX_CV_TEXT_CHARS);
};
