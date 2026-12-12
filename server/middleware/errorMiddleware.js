function errorMiddleware(err, req, res, _next) {
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((error) => error.message);
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path}: ${err.value}` });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(400).json({ message: `Duplicate value for ${field}` });
  }

  if (err.statusCode === 404) {
    return res.status(404).json({ message: err.message || 'Not found' });
  }

  console.error('Unhandled error:', err);
  return res.status(err.statusCode || 500).json({
    message: err.message || 'Internal server error',
  });
}

module.exports = errorMiddleware;
