// A small custom error that carries an HTTP status code.
// Example: throw new AppError('Location not found', 404)
// The error handler in app.js turns it into a JSON response.
class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}

module.exports = { AppError };
