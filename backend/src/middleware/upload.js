import multer from 'multer';
import { UPLOAD_LIMITS } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: UPLOAD_LIMITS.MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const hasPdfMime = file.mimetype === 'application/pdf';
    const hasPdfExt = /\.pdf$/i.test(file.originalname || '');
    if (!hasPdfMime || !hasPdfExt) {
      return cb(new ApiError(400, 'Only PDF files (.pdf) are allowed'));
    }
    return cb(null, true);
  },
});

export const uploadSinglePdf = upload.single('cv');

/**
 * Verifies the uploaded buffer starts with %PDF magic bytes.
 */
export const verifyPdfMagicBytes = (req, _res, next) => {
  if (!req.file) {
    return next();
  }
  const buf = req.file.buffer;
  if (!buf || buf.length < 4 || buf.subarray(0, 4).toString('ascii') !== '%PDF') {
    return next(new ApiError(400, 'Invalid PDF file signature'));
  }
  return next();
};
