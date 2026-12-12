const mongoose = require('mongoose');

const INCIDENT_STATUSES = [
  'Investigating',
  'Identified',
  'Monitoring',
  'Resolved',
];

const INCIDENT_SEVERITIES = [
  'Low',
  'Medium',
  'High',
  'Critical',
];

const timelineNoteSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: INCIDENT_STATUSES,
    required: true,
  },
  message: {
    type: String,
    required: true,
    trim: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
}, {
  _id: false,
});

const incidentSchema = new mongoose.Schema({
  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  severity: {
    type: String,
    enum: INCIDENT_SEVERITIES,
    required: true,
  },
  status: {
    type: String,
    enum: INCIDENT_STATUSES,
    required: true,
  },
  timelineNotes: {
    type: [timelineNoteSchema],
    default: [],
  },
}, {
  timestamps: true,
});

// Instance method to enforce timeline note rules
incidentSchema.methods.canAddTimelineNote = function () {
  return this.status !== 'Resolved';
};

// Static method to recalculate Service status based on active incidents
incidentSchema.statics.recalcServiceStatus = function (serviceId) {
  return mongoose.model('Service').recalculateStatus(serviceId);
};

const Incident = mongoose.model('Incident', incidentSchema);

module.exports = Incident;
module.exports.INCIDENT_STATUSES = INCIDENT_STATUSES;
module.exports.INCIDENT_SEVERITIES = INCIDENT_SEVERITIES;
module.exports.timelineNoteSchema = timelineNoteSchema;