import pino from 'pino';
import type { DestinationStream, Logger } from 'pino';
import type { AppConfig } from './env.js';

export function createLogger(
  config: AppConfig,
  destination?: DestinationStream
): Logger {
  const options: pino.LoggerOptions = {
    level: config.LOG_LEVEL,
    base: null,
    redact: {
      paths: [
        'req.headers',
        'req.body',
        'res.headers',
        'authorization',
        'password',
        'email',
        'apiKey',
        'token'
      ],
      censor: '[REDACTED]'
    }
  };

  return destination
    ? pino(options, destination)
    : pino(options);
}