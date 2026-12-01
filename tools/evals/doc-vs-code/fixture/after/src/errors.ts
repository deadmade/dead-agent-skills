/** An order can't be created or changed as asked. */
export class OrderError extends Error {
  name = 'OrderError';
}

/** The checkout sent something that isn't valid. */
export class ValidationError extends Error {
  name = 'ValidationError';
}

/** Too many requests from one customer or agent. */
export class RateLimitError extends Error {
  name = 'RateLimitError';
}
