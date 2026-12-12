const mongoose = require('mongoose');
const Service = require('../models/Service');
const Incident = require('../models/Incident');
const asyncHandler = require('../middleware/asyncHandler');

const ALLOWED_SERVICE_FIELDS = [
  'name',
  'environment',
  'status',
  'description',
];

function pickFields(source, allowedKeys) {
  const result = {};
  for (const key of allowedKeys) {
    if (source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}

// GET /api/services
async function getServices(req, res) {
  const filter = {};
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.environment) {
    filter.environment = req.query.environment;
  }

  const services = await Service.find(filter).sort({ name: 1 });
  return res.json(services);
}

// GET /api/services/:id
async function getServiceById(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid service ID' });
  }

  const service = await Service.findById(req.params.id);
  if (!service) {
    return res.status(404).json({ message: 'Service not found' });
  }
  return res.json(service);
}

// POST /api/services
async function createService(req, res) {
  const payload = pickFields(req.body, ALLOWED_SERVICE_FIELDS);
  const service = await Service.create(payload);
  return res.status(201).json(service);
}

// PATCH / PUT /api/services/:id
async function updateService(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid service ID' });
  }

  const updates = pickFields(req.body, ALLOWED_SERVICE_FIELDS);
  const service = await Service.findByIdAndUpdate(
    req.params.id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!service) {
    return res.status(404).json({ message: 'Service not found' });
  }
  return res.json(service);
}

// DELETE /api/services/:id
async function deleteService(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid service ID' });
  }

  const service = await Service.findById(req.params.id);
  if (!service) {
    return res.status(404).json({ message: 'Service not found' });
  }

  const canDelete = await Service.deleteIfNoActive(service._id);
  if (!canDelete) {
    return res.status(409).json({
      message: 'Cannot delete service with active (unresolved) incidents',
    });
  }

  await Incident.deleteMany({
    serviceId: req.params.id,
    status: 'Resolved',
  });

  const activeIncident = await Incident.exists({
    serviceId: req.params.id,
    status: { $ne: 'Resolved' },
  });
  if (activeIncident) {
    return res.status(409).json({
      message: 'Cannot delete service with active (unresolved) incidents',
    });
  }

  await service.deleteOne();
  return res.json({ message: 'Service deleted', service });
}

module.exports = {
  getServices: asyncHandler(getServices),
  getServiceById: asyncHandler(getServiceById),
  createService: asyncHandler(createService),
  updateService: asyncHandler(updateService),
  deleteService: asyncHandler(deleteService),
};
