const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../index');
const Incident = require('../models/Incident');
const Service = require('../models/Service');
const statusSyncService = require('../services/statusSyncService');

const mongoUri =
  process.env.MONGODB_TEST_URI ||
  'mongodb://127.0.0.1:27017/frigga_test';
const serviceName = `jest-incident-${process.pid}-${Date.now()}`;

let serviceId;
let incidentId;

jest.setTimeout(30000);

beforeAll(async () => {
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  try {
    const service = await Service.findOne({ name: serviceName });
    const idToClean = service ? service._id : serviceId;
    if (idToClean) {
      await Incident.deleteMany({ serviceId: idToClean });
    }
    if (incidentId) {
      await Incident.deleteOne({ _id: incidentId });
    }
    if (service) {
      await Service.deleteOne({ _id: service._id });
    }
  } finally {
    await mongoose.disconnect();
  }
});

describe('Incident API integration', () => {
  test('creates a service', async () => {
    const response = await request(app)
      .post('/api/services')
      .set('x-user-role', 'admin')
      .send({ name: serviceName, environment: 'Production' })
      .expect(201);

    expect(response.body.name).toBe(serviceName);
    expect(response.body.status).toBe('Operational');
    serviceId = response.body._id;
  });

  test.each(['admin', 'engineer'])(
    'allows %s to list services and incidents',
    async (role) => {
      await request(app)
        .get('/api/services')
        .set('x-user-role', role)
        .expect(200);
      await request(app)
        .get('/api/incidents')
        .set('x-user-role', role)
        .expect(200);
    }
  );

  test('denies service creation and deletion to engineers', async () => {
    await request(app)
      .post('/api/services')
      .set('x-user-role', 'engineer')
      .send({ name: 'Engineer-created service', environment: 'Production' })
      .expect(403);

    const adminServiceName = `${serviceName}-admin-rbac`;
    let adminServiceId;
    try {
      const response = await request(app)
        .post('/api/services')
        .set('x-user-role', 'admin')
        .send({ name: adminServiceName, environment: 'Production' })
        .expect(201);
      adminServiceId = response.body._id;
      expect(response.body.name).toBe(adminServiceName);

      for (const method of ['patch', 'put']) {
        await request(app)[method](`/api/services/${adminServiceId}`)
          .set('x-user-role', 'engineer')
          .send({ status: 'Degraded' })
          .expect(403);
      }

      await request(app)
        .patch(`/api/services/${adminServiceId}`)
        .send({ description: 'Unauthenticated update' })
        .expect(403);

      await request(app)
        .patch(`/api/services/${adminServiceId}`)
        .set('x-user-role', 'admin')
        .send({ description: 'Admin metadata update' })
        .expect(200);

      const updateResponse = await request(app)
        .put(`/api/services/${adminServiceId}`)
        .set('x-user-role', 'admin')
        .send({ status: 'Degraded' })
        .expect(200);
      expect(updateResponse.body.status).toBe('Degraded');
    } finally {
      const adminService = await Service.findOne({ name: adminServiceName });
      const idToClean = adminService ? adminService._id : adminServiceId;
      if (idToClean) {
        await Incident.deleteMany({ serviceId: idToClean });
        await Service.deleteOne({ _id: idToClean });
      }
    }

    await request(app)
      .delete(`/api/services/${serviceId}`)
      .set('x-user-role', 'engineer')
      .expect(403);
  });

  test('creates a Critical incident and syncs the linked service to Outage', async () => {
    const response = await request(app)
      .post('/api/incidents')
      .send({
        title: 'Integration test incident',
        severity: 'Critical',
        status: 'Investigating',
        serviceId,
      })
      .expect(201);

    incidentId = response.body._id;
    expect(response.body.serviceId._id).toBe(serviceId);

    const service = await Service.findById(serviceId);
    expect(service.status).toBe('Outage');
  });

  test('does not delete a service while it has active incidents', async () => {
    await request(app)
      .delete(`/api/services/${serviceId}`)
      .set('x-user-role', 'admin')
      .expect(409);

    expect(await Service.findById(serviceId)).not.toBeNull();
    expect(await Incident.findById(incidentId)).not.toBeNull();
  });

  test('resolving the incident timeline returns the service to Operational', async () => {
    await request(app)
      .post(`/api/incidents/${incidentId}/timeline`)
      .send({
        status: 'Resolved',
        message: 'Integration test incident resolved',
      })
      .expect(201);

    const service = await Service.findById(serviceId);
    expect(service.status).toBe('Operational');
  });

  test('allows reopening a resolved incident with a note in one PATCH', async () => {
    const response = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .send({
        status: 'Monitoring',
        note: 'Investigation resumed',
      })
      .expect(200);

    expect(response.body.status).toBe('Monitoring');
    expect(response.body.timelineNotes.at(-1)).toMatchObject({
      status: 'Monitoring',
      message: 'Investigation resumed',
    });
    expect((await Service.findById(serviceId)).status).toBe('Outage');
  });

  test('still blocks notes when a resolved incident remains resolved', async () => {
    await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .send({ status: 'Resolved' })
      .expect(200);

    const incidentBeforeNote = await Incident.findById(incidentId);
    await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .send({ note: 'Should be rejected' })
      .expect(400, {
        message: 'Cannot add timeline notes to a Resolved incident',
      });

    const incidentAfterNote = await Incident.findById(incidentId);
    expect(incidentAfterNote.timelineNotes).toHaveLength(
      incidentBeforeNote.timelineNotes.length
    );
    expect((await Service.findById(serviceId)).status).toBe('Operational');
  });

  test('recalculates status with strict severity precedence on create, update and delete', async () => {
    const name = `${serviceName}-precedence`;
    const serviceResponse = await request(app)
      .post('/api/services')
      .set('x-user-role', 'admin')
      .send({ name, environment: 'Production' })
      .expect(201);
    const precedenceServiceId = serviceResponse.body._id;
    const createdIncidentIds = [];

    async function createIncident(severity) {
      const response = await request(app)
        .post('/api/incidents')
        .send({
          title: `${severity} precedence test`,
          severity,
          status: 'Investigating',
          serviceId: precedenceServiceId,
        })
        .expect(201);
      createdIncidentIds.push(response.body._id);
      return response.body._id;
    }

    try {
      const lowIncidentId = await createIncident('Low');
      expect((await Service.findById(precedenceServiceId)).status).toBe(
        'Operational'
      );

      const mediumIncidentId = await createIncident('Medium');
      expect((await Service.findById(precedenceServiceId)).status).toBe(
        'Degraded'
      );

      await request(app)
        .delete(`/api/incidents/${mediumIncidentId}`)
        .expect(200);
      expect((await Service.findById(precedenceServiceId)).status).toBe(
        'Operational'
      );

      const highIncidentId = await createIncident('High');
      expect((await Service.findById(precedenceServiceId)).status).toBe(
        'Degraded'
      );

      const criticalIncidentId = await createIncident('Critical');
      expect((await Service.findById(precedenceServiceId)).status).toBe(
        'Outage'
      );

      await request(app)
        .patch(`/api/incidents/${criticalIncidentId}`)
        .send({ status: 'Resolved' })
        .expect(200);
      expect((await Service.findById(precedenceServiceId)).status).toBe(
        'Degraded'
      );

      await request(app)
        .delete(`/api/incidents/${highIncidentId}`)
        .expect(200);
      expect((await Service.findById(precedenceServiceId)).status).toBe(
        'Operational'
      );

      await request(app)
        .delete(`/api/incidents/${lowIncidentId}`)
        .expect(200);
      expect((await Service.findById(precedenceServiceId)).status).toBe(
        'Operational'
      );
    } finally {
      await Incident.deleteMany({ serviceId: precedenceServiceId });
      await Service.deleteOne({ _id: precedenceServiceId });
    }
  });

  test('returns 400 for an invalid incident payload', async () => {
    const response = await request(app)
      .post('/api/incidents')
      .send({
        title: 'Invalid severity test',
        severity: 'Invalid',
        status: 'Investigating',
        serviceId,
      })
      .expect(400);

    expect(response.body.message).toBe('Validation failed');
  });

  test('returns clean 400 and 404 responses for invalid and missing ObjectIds', async () => {
    await request(app)
      .get('/api/services/not-an-object-id')
      .expect(400, { message: 'Invalid service ID' });
    await request(app)
      .get('/api/incidents/not-an-object-id')
      .expect(400, { message: 'Invalid incident ID' });

    const missingId = new mongoose.Types.ObjectId().toString();
    await request(app)
      .get(`/api/services/${missingId}`)
      .expect(404, { message: 'Service not found' });
    await request(app)
      .get(`/api/incidents/${missingId}`)
      .expect(404, { message: 'Incident not found' });
  });

  test('preserves an active incident created during service deletion', async () => {
    const deleteGuard = jest
      .spyOn(Service, 'deleteIfNoActive')
      .mockImplementation(async (id) => {
        await Incident.create({
          serviceId: id,
          title: 'Concurrent active incident',
          severity: 'High',
          status: 'Investigating',
        });
        return true;
      });

    try {
      await request(app)
        .delete(`/api/services/${serviceId}`)
        .set('x-user-role', 'admin')
        .expect(409);
    } finally {
      deleteGuard.mockRestore();
    }

    const activeIncident = await Incident.findOne({
      serviceId,
      status: { $ne: 'Resolved' },
    });
    expect(activeIncident).not.toBeNull();
    expect(await Incident.countDocuments({ serviceId, status: 'Resolved' })).toBe(0);
    expect(await Service.findById(serviceId)).not.toBeNull();

    await request(app)
      .post(`/api/incidents/${activeIncident._id}/timeline`)
      .send({
        status: 'Resolved',
        message: 'Concurrent test incident resolved',
      })
      .expect(201);
  });

  test('deletes historical incidents when deleting a service', async () => {
    await request(app)
      .delete(`/api/services/${serviceId}`)
      .set('x-user-role', 'admin')
      .expect(200);

    expect(await Incident.countDocuments({ serviceId })).toBe(0);
    expect(await Service.findById(serviceId)).toBeNull();
  });

  test('returns an error when incident status synchronization fails', async () => {
    const syncServiceName = `${serviceName}-sync-failure`;
    const serviceResponse = await request(app)
      .post('/api/services')
      .set('x-user-role', 'admin')
      .send({ name: syncServiceName, environment: 'Production' })
      .expect(201);
    const syncServiceId = serviceResponse.body._id;
    const recalculateStatus = jest
      .spyOn(statusSyncService, 'recalculateServiceStatus')
      .mockRejectedValue(new Error('Status synchronization failed'));
    const logError = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const response = await request(app)
        .post('/api/incidents')
        .send({
          title: 'Status sync failure test',
          severity: 'High',
          status: 'Investigating',
          serviceId: syncServiceId,
        })
        .expect(500);

      expect(response.body.message).toBe('Status synchronization failed');
    } finally {
      recalculateStatus.mockRestore();
      logError.mockRestore();
      await Incident.deleteMany({ serviceId: syncServiceId });
      await Service.deleteOne({ _id: syncServiceId });
    }
  });
});
