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

// Pre-save middleware: after saving an Incident, sync the parent Service's status
incidentSchema.pre('save', async function (next) {
  // Only sync if this is a new incident or status changed to something other than Resolved
  // We'll sync after save using static method; just mark for post-save handling
  next();
});

// Post-save middleware: sync parent Service status after Incident create/save
incidentSchema.post('save', async function (doc) {
  try {
    await mongoose.model('Service').recalculateStatus(doc.serviceId);
  } catch (err) {
    // Log but don't block the incident save
    console.error('Error syncing Service status after Incident save:', err.message);
  }
});

// Post-update middleware: sync parent Service status after findOneAndUpdate / findByIdAndUpdate
incidentSchema.post('findOneAndUpdate', async function (doc) {
  if (!doc) return;
  try {
    await mongoose.model('Service').recalculateStatus(doc.serviceId);
  } catch (err) {
    console.error('Error syncing Service status after Incident update:', err.message);
  }
});

// Post-delete middleware: sync parent Service status after findOneAndDelete / findByIdAndDelete
incidentSchema.post('findOneAndDelete', async function (doc) {
  if (!doc) return;
  try {
    await mongoose.model('Service').recalculateStatus(doc.serviceId);
  } catch (err) {
    console.error('Error syncing Service status after Incident delete:', err.message);
  }
});

// Post-deleteOne document middleware: sync parent Service status after doc.deleteOne()
incidentSchema.post('deleteOne', { document: true, query: false }, async function (doc) {
  if (!doc) return;
  try {
    await mongoose.model('Service').recalculateStatus(doc.serviceId);
  } catch (err) {
    console.error('Error syncing Service status after Incident deleteOne:', err.message);
  }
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