import { STATUS_CODES } from 'node:http';

export class HttpError extends Error {
  constructor(status, code, message, details = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function notFound(_req, _res, next) {
  next(new HttpError(404, 'NOT_FOUND', 'Endpoint not found.'));
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof HttpError) {
    return res.status(error.status).json({
      error: { code: error.code, message: error.message, details: error.details },
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Request body must contain valid JSON.', details: {} },
    });
  }

  if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
    const message = STATUS_CODES[error.status] ?? 'Request rejected';
    return res.status(error.status).json({
      error: { code: message.toUpperCase().replaceAll(/[^A-Z0-9]+/g, '_'), message, details: {} },
    });
  }

  console.error(process.env.NODE_ENV === 'production' ? 'Internal request error' : error);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected server error occurred.', details: {} },
  });
}
