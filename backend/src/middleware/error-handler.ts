import type { ErrorRequestHandler } from 'express';
import type { Logger } from 'pino';
import { AppError } from '../utils/app-error.js';
import { getRequestId, sendError } from '../utils/api-response.js';

export function createErrorHandler(logger: Logger): ErrorRequestHandler {
  return (error: unknown, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }

    if (error instanceof URIError && 'status' in error && error.status === 400) {
      sendError(res, 400, 'INVALID_REQUEST', 'Malformed request URL');
      return;
    }

    if (error instanceof AppError) {
      sendError(
        res,
        error.status,
        error.code,
        error.message,
        error.details
      );
      return;
    }

    const type =
      typeof error === 'object' && error !== null && 'type' in error
        ? error.type
        : undefined;

    if (type === 'entity.parse.failed') {
      sendError(res, 400, 'INVALID_JSON', 'Malformed JSON request');
      return;
    }

    if (type === 'entity.too.large') {
      sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
      return;
    }

    if (type === 'encoding.unsupported' || type === 'charset.unsupported') {
      sendError(res, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Unsupported encoding');
      return;
    }

    if (type === 'request.aborted' || type === 'request.size.invalid') {
      sendError(res, 400, 'INVALID_REQUEST', 'Invalid request body');
      return;
    }

    logger.error({
      requestId: getRequestId(res),
      code: 'INTERNAL_ERROR'
    }, 'Unhandled request failure');

    sendError(
      res,
      500,
      'INTERNAL_ERROR',
      'An unexpected server error occurred'
    );
  };
}
