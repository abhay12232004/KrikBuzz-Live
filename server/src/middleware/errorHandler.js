import { AppError } from '../utils/AppError.js';
import { logError } from '../utils/logger.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details || []
      }
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid JSON body', details: [] }
    });
  }

  if (err && err.code === 11000) {
    return res.status(409).json({
      error: { code: 'CONFLICT', message: 'Resource already exists', details: [] }
    });
  }

  logError('Unhandled error', { message: err?.message, name: err?.name });
  return res.status(500).json({
    error: {
      code: 'INTERNAL',
      message: 'Something went wrong on the server',
      details: []
    }
  });
}
