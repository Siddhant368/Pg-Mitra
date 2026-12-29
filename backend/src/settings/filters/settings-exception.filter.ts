import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class SettingsExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Unable to process settings request';
    let errors: string[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (body && typeof body === 'object') {
        const res = body as { message?: string | string[]; error?: string };
        if (Array.isArray(res.message)) {
          message = res.message[0] || 'Validation failed';
          errors = res.message;
        } else if (typeof res.message === 'string') {
          message = res.message;
          errors = status >= 400 && status < 500 ? [res.message] : [];
        } else if (typeof res.error === 'string') {
          message = res.error;
        }
      }
    } else if (exception && typeof exception === 'object') {
      const err = exception as { code?: number; name?: string; keyPattern?: Record<string, unknown>; message?: string };
      if (err.code === 11000) {
        status = HttpStatus.CONFLICT;
        const field = Object.keys(err.keyPattern || {})[0] || 'record';
        message = `A record with this ${field} already exists.`;
        errors = [message];
      } else if (err.name === 'CastError') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Invalid identifier format.';
        errors = [message];
      } else if (err.name === 'ValidationError') {
        status = HttpStatus.BAD_REQUEST;
        message = err.message || 'Database validation failed.';
        errors = [message];
      }
    }

    response.status(status).json({
      success: false,
      message,
      errors,
    });
  }
}
