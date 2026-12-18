import type { NextFunction, Request, Response } from 'express';

export function notFoundHandler(_request: Request, response: Response): void {
  response.status(404).json({ error: 'Endpoint not found' });
}

export function errorHandler(
  error: Error,
  _request: Request,
  response: Response,
  _next: NextFunction
): void {
  console.error('[backend]', error.message);
  response.status(500).json({ error: 'Internal server error', message: error.message });
}
