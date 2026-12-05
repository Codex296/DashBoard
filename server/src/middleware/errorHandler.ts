import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Handle malformed JSON body from express.json()
  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({
      ok: false,
      error: 'Invalid request',
      details: [{ path: 'body', message: 'Malformed JSON payload' }],
    });
    return;
  }

  // Handle payload too large
  if (
    err &&
    typeof err === 'object' &&
    'type' in err &&
    (err as { type?: string }).type === 'entity.too.large'
  ) {
    res.status(413).json({
      ok: false,
      error: 'Payload too large',
    });
    return;
  }

  // Log internally without leaking stack traces to client
  console.error('[Server Error]', err instanceof Error ? err.message : 'Unknown error');

  if (!res.headersSent) {
    res.status(500).json({
      ok: false,
      error: 'Internal server error',
    });
  }
}
