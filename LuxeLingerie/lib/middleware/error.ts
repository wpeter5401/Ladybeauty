import type { VercelResponse } from '@vercel/node';

export class APIError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}

/**
 * Handle errors in API functions
 */
export function handleError(error: unknown, res: VercelResponse): void {
  console.error('API Error:', error);

  if (error instanceof APIError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }

  if (error instanceof Error) {
    res.status(500).json({ message: error.message });
    return;
  }

  res.status(500).json({ message: 'Internal server error' });
}
