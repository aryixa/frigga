const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
require('dotenv').config();
const { connectDB, disconnectDB } = require('./config/db');
const Service = require('./models/Service');
const Incident = require('./models/Incident');

const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60 * 1000);

const SEED_SERVICES = [
  {
    name: 'Auth API',
    environment: 'Production',
    status: 'Operational',
    description:
      'OAuth 2.0, JWT issuance, session validation, and SSO identity broker.',
  },
  {
    name: 'Payment Gateway',
    environment: 'Production',
    status: 'Degraded',
    description:
      'Card tokenization, 3DS verification, and multi-processor checkout routing.',
  },
  {
    name: 'Primary Postgres',
    environment: 'Production',
    status: 'Operational',
    description:
      'Primary transactional PostgreSQL cluster with synchronous multi-AZ standby.',
  },
  {
    name: 'Redis Cache',
    environment: 'Production',
    status: 'Operational',
    description:
      'Distributed in-memory store for session state, rate limits, and hot queries.',
  },
  {
    name: 'Worker Queue',
    environment: 'Production',
    status: 'Outage',
    description:
      'Asynchronous job scheduler for webhooks, email dispatch, and invoice PDFs.',
  },
];

function buildSeedIncidents(serviceByName) {
  return [
    {
      serviceId: serviceByName.get('Payment Gateway')._id,
      title: 'Elevated p95 latency on Payment Gateway',
      severity: 'High',
      status: 'Monitoring',
      timelineNotes: [
        {
          status: 'Investigating',
          message:
            'Automated synthetic probes detected p95 latency crossing 500ms on /v1/charges.',
          createdAt: minutesAgo(95),
        },
        {
          status: 'Identified',
          message:
            'Root cause isolated to packet loss on primary acquirer link; failing over 70% of traffic to secondary processor.',
          createdAt: minutesAgo(62),
        },
        {
          status: 'Monitoring',
          message:
            'Traffic shift complete. Error rate dropped below 0.2% and latency is stabilizing while we monitor recovery.',
          createdAt: minutesAgo(28),
        },
      ],
    },
    {
      serviceId: serviceByName.get('Worker Queue')._id,
      title: 'Worker Queue consumer stall and webhook backlog',
      severity: 'Critical',
      status: 'Investigating',
      timelineNotes: [
        {
          status: 'Investigating',
          message:
            'Queue depth exceeded 85,000 pending jobs; consumer pods hit OOM limits during a retry storm.',
          createdAt: minutesAgo(40),
        },
        {
          status: 'Investigating',
          message:
            'Scaled worker replicas from 12 to 36 and capped concurrent retries to stabilize queue processing.',
          createdAt: minutesAgo(15),
        },
      ],
    },
    {
      serviceId: serviceByName.get('Auth API')._id,
      title: 'Intermittent 401 errors after Auth API key rotation',
      severity: 'Medium',
      status: 'Resolved',
      timelineNotes: [
        {
          status: 'Investigating',
          message:
            'Received spike in 401 Unauthorized responses immediately following scheduled RS256 signing key rotation.',
          createdAt: minutesAgo(420),
        },
        {
          status: 'Identified',
          message:
            'Identified stale JWKS cache entries on edge proxies honoring a 15-minute max-age header.',
          createdAt: minutesAgo(408),
        },
        {
          status: 'Monitoring',
          message:
            'Issued cache purge across edge nodes and lowered JWKS cache TTL to 60 seconds.',
          createdAt: minutesAgo(396),
        },
        {
          status: 'Resolved',
          message:
            'Token validation error rate returned to 0.00% across all regions. Incident resolved.',
          createdAt: minutesAgo(385),
        },
      ],
    },
  ];
}

async function seedDatabase() {
  await connectDB();

  await Incident.deleteMany({});
  await Service.deleteMany({});

  const insertedServices = await Service.insertMany(SEED_SERVICES);
  const serviceByName = new Map(insertedServices.map((svc) => [svc.name, svc]));

  const incidentsPayload = buildSeedIncidents(serviceByName);
  const insertedIncidents = await Incident.insertMany(incidentsPayload);

  await Promise.all(
    insertedServices.map((svc) => Service.recalculateStatus(svc._id))
  );

  console.log(
    `Seeded ${insertedServices.length} services and ${insertedIncidents.length} incidents.`
  );

  return { services: insertedServices, incidents: insertedIncidents };
}

if (require.main === module) {
  (async () => {
    try {
      await seedDatabase();
    } catch (err) {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    } finally {
      try {
        await disconnectDB();
      } catch (err) {
        console.error('Failed to disconnect from MongoDB:', err);
        process.exitCode = 1;
      }
    }
  })().catch((err) => {
    console.error('Unexpected seed runner failure:', err);
    process.exitCode = 1;
  });
}

module.exports = seedDatabase;
