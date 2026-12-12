const Incident = require('../models/Incident');
const Service = require('../models/Service');

async function recalculateServiceStatus(serviceId) {
  const activeIncidents = await Incident.find({
    serviceId,
    status: { $ne: 'Resolved' },
  })
    .select('severity')
    .lean();

  const hasCritical = activeIncidents.some(
    (incident) => incident.severity === 'Critical'
  );
  const hasHighOrMedium = activeIncidents.some(
    (incident) =>
      incident.severity === 'High' || incident.severity === 'Medium'
  );

  const status = hasCritical
    ? 'Outage'
    : hasHighOrMedium
      ? 'Degraded'
      : 'Operational';

  const service = await Service.findById(serviceId);
  if (!service) return null;

  if (service.status !== status) {
    service.status = status;
    await service.save();
  }

  return service;
}

module.exports = { recalculateServiceStatus };
