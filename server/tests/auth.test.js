const request = require('supertest');
const app = require('../index');

describe('Authentication API', () => {
  test('returns the admin demo account for valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@frigga', password: 'admin123' })
      .expect(200);

    expect(response.body).toEqual({
      email: 'admin@frigga',
      name: 'Admin User',
      role: 'admin',
    });
  });

  test('returns the engineer demo account for valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'engineer@frigga', password: 'eng123' })
      .expect(200);

    expect(response.body).toEqual({
      email: 'engineer@frigga',
      name: 'On-Call Engineer',
      role: 'engineer',
    });
  });

  test('rejects invalid credentials', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@frigga', password: 'wrong-password' })
      .expect(401, { message: 'Invalid credentials' });
  });
});

describe('Role-protected routes', () => {
  test.each([undefined, 'engineer'])(
    'requires admin to create or delete services (role: %s)',
    async (role) => {
      const createRequest = request(app)
        .post('/api/services')
        .send({ name: 'Forbidden Service', environment: 'Production' });
      const deleteRequest = request(app).delete(
        '/api/services/507f1f77bcf86cd799439011'
      );

      if (role) {
        createRequest.set('x-user-role', role);
        deleteRequest.set('x-user-role', role);
      }

      await createRequest.expect(403, {
        message: 'Admin privileges required',
      });
      await deleteRequest.expect(403, {
        message: 'Admin privileges required',
      });
    }
  );

  test.each(['admin', 'engineer'])(
    'allows %s to reach GET service and incident routes',
    async (role) => {
      await request(app)
        .get('/api/services/not-an-object-id')
        .set('x-user-role', role)
        .expect(400);

      await request(app)
        .get('/api/incidents?serviceId=not-an-object-id')
        .set('x-user-role', role)
        .expect(400);
    }
  );

  test.each(['admin', 'engineer'])(
    'allows %s through every incident route guard',
    async (role) => {
      const requests = [
        request(app).get('/api/incidents/not-an-object-id'),
        request(app).post('/api/incidents').send({}),
        request(app).patch('/api/incidents/not-an-object-id').send({}),
        request(app).put('/api/incidents/not-an-object-id').send({}),
        request(app)
          .post('/api/incidents/not-an-object-id/timeline')
          .send({ message: 'Test note' }),
        request(app).delete('/api/incidents/not-an-object-id'),
      ];

      const responses = await Promise.all(
        requests.map((routeRequest) =>
          routeRequest.set('x-user-role', role)
        )
      );

      expect(responses.map((response) => response.status)).toEqual([
        400, 400, 400, 400, 400, 400,
      ]);
    }
  );

  test('rejects unknown roles on role-checked routes', async () => {
    await request(app)
      .get('/api/incidents?serviceId=not-an-object-id')
      .set('x-user-role', 'visitor')
      .expect(403);
  });
});
