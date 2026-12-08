import { logger } from '../utils/logger.js';

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: { message: 'Resource not found' },
  });
};

export const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode && Number.isInteger(err.statusCode) ? err.statusCode : 500;

  // Handle Multer errors cleanly
  if (err.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5 MB limit'
        : 'Invalid file upload';
    return res.status(400).json({
      success: false,
      error: { message },
    });
  }

  if (statusCode >= 500) {
    logger.error('unhandled_error', {
      statusCode,
      path: req.originalUrl,
      method: req.method,
      userId: req.user?.id || null,
      message: err.message,
    });
  } else {
    logger.warn('operational_error', {
      statusCode,
      path: req.originalUrl,
      method: req.method,
      userId: req.user?.id || null,
      message: err.message,
    });
  }

  const clientMessage =
    statusCode >= 500 ? 'Something went wrong. Please try again later.' : err.message;

  res.status(statusCode).json({
    success: false,
    error: {
      message: clientMessage,
      ...(statusCode < 500 && err.details ? { details: err.details } : {}),
    },
  });
};
