const notFound = (req, res, next) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message;
  let errors;

  if (err.name === 'ValidationError') {
    // Mongoose validation failed (required, min, enum, etc.)
    status = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => e.message);
  } else if (err.name === 'CastError') {
    // Bad ObjectId or wrong data type
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    // Duplicate key (unique index)
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    message = `A record with this ${field} already exists`;
  } else if (err.type === 'entity.parse.failed') {
    // Malformed JSON body
    status = 400;
    message = 'Invalid JSON in request body';
  }

  if (status === 500) {
    console.error(err);
    message = 'Something went wrong on the server';
  }

  res.status(status).json({ message, ...(errors && { errors }) });
};

module.exports = { notFound, errorHandler };