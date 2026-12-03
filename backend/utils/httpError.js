class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function handleError(res, error, fallback = "Something went wrong") {
  if (error instanceof HttpError) {
    return res.status(error.status).json(error.code ? { message: error.message, code: error.code } : { message: error.message });
  }
  console.error(error);
  res.status(500).json({ message: fallback });
}

module.exports = { HttpError, handleError };