const assert = require('node:assert/strict');
const test = require('node:test');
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

test('CastError returns a 400 JSON response', () => {
  const error = Object.assign(new Error('Cast failed'), {
    name: 'CastError',
    path: '_id',
    value: 'invalid',
  });
  const response = createResponse();

  errorMiddleware(error, {}, response, () => {});

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, { message: 'Invalid _id: invalid' });
});

test('ValidationError returns validation messages with status 400', () => {
  const error = Object.assign(new Error('Invalid document'), {
    name: 'ValidationError',
    errors: { name: { message: 'Name is required' } },
  });
  const response = createResponse();

  errorMiddleware(error, {}, response, () => {});

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, {
    message: 'Validation failed',
    errors: ['Name is required'],
  });
});

test('duplicate key errors return a 400 JSON response', () => {
  const error = Object.assign(new Error('Duplicate key'), {
    code: 11000,
    keyPattern: { name: 1 },
  });
  const response = createResponse();

  errorMiddleware(error, {}, response, () => {});

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, { message: 'Duplicate value for name' });
});

test('not-found errors return a 404 JSON response', () => {
  const response = createResponse();

  errorMiddleware(
    { statusCode: 404, message: 'Service not found' },
    {},
    response,
    () => {}
  );

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.body, { message: 'Service not found' });
});

test('asyncHandler forwards rejected handlers to Express next', async () => {
  const error = new Error('Database failed');
  let forwarded;
  const handler = asyncHandler(async () => {
    throw error;
  });

  await handler({}, {}, (caught) => {
    forwarded = caught;
  });

  assert.equal(forwarded, error);
});
