class APIError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'APIError';
  }
}

function handleError(error, res) {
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

export { APIError, handleError };
export default { APIError, handleError };
