const mongoose = require('mongoose');

const SERVICE_ENVIRONMENTS = [
  'Production',
  'Staging',
  'Development',
];

const SERVICE_STATUSES = [
  'Operational',
  'Degraded',
  'Outage',
];

const serviceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  environment: {
    type: String,
    enum: SERVICE_ENVIRONMENTS,
    required: true,
  },
  status: {
    type: String,
    enum: SERVICE_STATUSES,
    default: 'Operational',
  },
  description: {
    type: String,
    trim: true,
    default: '',
  },
}, {
  timestamps: true,
});

// Function to sync Service status based on active incidents
async function syncServiceStatus(serviceId) {
  const Service = mongoose.model('Service');
  const Incident = mongoose.model('Incident');

  const service = await Service.findById(serviceId);
  if (!service) return;

  const activeIncidents = await Incident.find({
    serviceId,
    status: { $ne: 'Resolved' },
  }).lean();

  if (activeIncidents.length === 0) {
    service.status = 'Operational';
  } else {
    const severityRank = {
      Low: 0,
      Medium: 1,
      High: 2,
      Critical: 3,
    };

    let maxRank = -1;
    activeIncidents.forEach(inc => {
      const rank = severityRank[inc.severity] || 0;
      if (rank > maxRank) maxRank = rank;
    });

    if (maxRank >= 3) {
      service.status = 'Outage';
    } else if (maxRank >= 2) {
      service.status = 'Degraded';
    } else {
      service.status = 'Degraded';
    }
  }

  await service.save();
}

// Static method for external callers
serviceSchema.statics.recalculateStatus = function (serviceId) {
  return syncServiceStatus(serviceId);
};

// Helper method to check if service has any active incidents
serviceSchema.methods.isActive = function () {
  const Incident = mongoose.model('Incident');
  return Incident.find({ serviceId: this._id, status: { $ne: 'Resolved' } }).exec().then(incidents => incidents.length > 0);
};

// Instance method to block deletion if active incidents exist
serviceSchema.statics.deleteIfNoActive = async function (serviceId) {
  const Incident = mongoose.model('Incident');
  const hasActive = await Incident.find({ serviceId, status: { $ne: 'Resolved' } }).exec();
  return hasActive.length === 0;
};

const Service = mongoose.model('Service', serviceSchema);

module.exports = Service;