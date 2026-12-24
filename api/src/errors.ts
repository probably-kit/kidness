import type { ErrorRequestHandler } from 'express';
import type { ErrorCode } from '@kidness/shared/contracts';
import { ZodError } from 'zod';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: ErrorCode, readonly field?: string) {
    super(code);
  }
}

export const handleError: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  if (error instanceof ApiError) {
    response.status(error.status).json({ code: error.code, field: error.field });
    return;
  }
  if (error instanceof ZodError) {
    const field = error.issues[0]?.path[0];
    response.status(400).json({ code: 'INVALID_INPUT', field: typeof field === 'string' ? field : undefined });
    return;
  }
  if (error instanceof SyntaxError && 'status' in error && error.status === 400) {
    response.status(400).json({ code: 'INVALID_INPUT' });
    return;
  }
  if (error instanceof Error && 'status' in error && error.status === 413) {
    response.status(413).json({ code: 'TOO_LARGE' });
    return;
  }
  response.status(500).json({ code: 'INTERNAL' });
};

