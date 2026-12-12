const asyncHandler = require('../middleware/asyncHandler');
const errorMiddleware = require('../middleware/errorMiddleware');

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

describe('Error middleware', () => {
  test('returns a clean 400 response for an invalid ObjectId CastError', () => {
    const error = Object.assign(new Error('Cast failed'), {
      name: 'CastError',
      path: '_id',
      value: 'not-an-object-id',
    });
    const response = createResponse();

    errorMiddleware(error, {}, response, jest.fn());

    expect(response.statusCode).toBe(400);
    expect(response.body).toEqual({
      message: 'Invalid _id: not-an-object-id',
    });
  });

  test('returns validation details with status 400', () => {
    const error = Object.assign(new Error('Invalid document'), {
      name: 'ValidationError',
      errors: { name: { message: 'Name is required' } },
    });
    const response = createResponse();

    errorMiddleware(error, {}, response, jest.fn());

    expect(response.statusCode).toBe(400);
    expect(response.body).toEqual({
      message: 'Validation failed',
      errors: ['Name is required'],
    });
  });

  test('returns a clean 400 response for duplicate key errors', () => {
    const error = Object.assign(new Error('Duplicate key'), {
      code: 11000,
      keyPattern: { name: 1 },
    });
    const response = createResponse();

    errorMiddleware(error, {}, response, jest.fn());

    expect(response.statusCode).toBe(400);
    expect(response.body).toEqual({ message: 'Duplicate value for name' });
  });

  test('preserves explicit 404 responses', () => {
    const response = createResponse();

    errorMiddleware(
      { statusCode: 404, message: 'Service not found' },
      {},
      response,
      jest.fn()
    );

    expect(response.statusCode).toBe(404);
    expect(response.body).toEqual({ message: 'Service not found' });
  });
});

test('asyncHandler forwards rejected handlers to Express next', async () => {
  const error = new Error('Database failed');
  const next = jest.fn();
  const handler = asyncHandler(async () => {
    throw error;
  });

  await handler({}, {}, next);

  expect(next).toHaveBeenCalledWith(error);
});
