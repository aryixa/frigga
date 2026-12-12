const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const Service = require('../models/Service');

const POPULATE_SERVICE = {
  path: 'serviceId',
  select: 'name environment status',
};

const ALLOWED_INCIDENT_FIELDS = ['title', 'severity', 'status'];

function extractNoteText(body) {
  if (!body) return '';
  const raw = body.note !== undefined ? body.note : body.message;
  return raw !== undefined && raw !== null ? String(raw).trim() : '';
}

// GET /api/incidents
async function getIncidents(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }
    if (req.query.severity) {
      filter.severity = req.query.severity;
    }
    if (req.query.serviceId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.serviceId)) {
        return res.status(400).json({ message: 'Invalid serviceId filter' });
      }
      filter.serviceId = req.query.serviceId;
    }

    const incidents = await Incident.find(filter)
      .populate(POPULATE_SERVICE)
      .sort({ createdAt: -1 });

    return res.json(incidents);
  } catch (err) {
    return next(err);
  }
}

// GET /api/incidents/:id
async function getIncidentById(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid incident ID' });
    }

    const incident = await Incident.findById(req.params.id).populate(
      POPULATE_SERVICE
    );
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }
    return res.json(incident);
  } catch (err) {
    return next(err);
  }
}

// POST /api/incidents
async function createIncident(req, res, next) {
  try {
    const { title, severity, status, serviceId, timelineNotes } = req.body;

    if (!title || !severity || !status || !serviceId) {
      return res.status(400).json({
        message: 'title, severity, status, and serviceId are required',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(serviceId)) {
      return res.status(400).json({ message: 'Invalid serviceId' });
    }

    const serviceExists = await Service.exists({ _id: serviceId });
    if (!serviceExists) {
      return res.status(404).json({ message: 'Parent service not found' });
    }

    const noteText = extractNoteText(req.body);
    const initialTimelineNotes =
      Array.isArray(timelineNotes) && timelineNotes.length > 0
        ? timelineNotes.map((entry) => ({
            status: entry.status || status,
            message: extractNoteText(entry),
            createdAt: entry.createdAt || new Date(),
          }))
        : [
            {
              status,
              message: noteText || `${title} investigation opened.`,
              createdAt: new Date(),
            },
          ];

    const incident = await Incident.create({
      serviceId,
      title,
      severity,
      status,
      timelineNotes: initialTimelineNotes,
    });

    await incident.populate(POPULATE_SERVICE);
    return res.status(201).json(incident);
  } catch (err) {
    return next(err);
  }
}

// PATCH / PUT /api/incidents/:id
async function updateIncident(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid incident ID' });
    }

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    const noteText = extractNoteText(req.body);
    const hasIncomingNotes =
      req.body.timelineNotes !== undefined || Boolean(noteText);

    if (hasIncomingNotes && !incident.canAddTimelineNote()) {
      return res
        .status(400)
        .json({ message: 'Cannot add timeline notes to a Resolved incident' });
    }

    for (const field of ALLOWED_INCIDENT_FIELDS) {
      if (req.body[field] !== undefined) {
        incident[field] = req.body[field];
      }
    }

    if (req.body.timelineNotes !== undefined) {
      const incoming = Array.isArray(req.body.timelineNotes)
        ? req.body.timelineNotes
        : [req.body.timelineNotes];

      for (const entry of incoming) {
        const entryMessage = extractNoteText(entry);
        if (entryMessage) {
          incident.timelineNotes.push({
            status: entry.status || incident.status,
            message: entryMessage,
            createdAt: entry.createdAt || new Date(),
          });
        }
      }
    } else if (noteText) {
      incident.timelineNotes.push({
        status: incident.status,
        message: noteText,
        createdAt: new Date(),
      });
    }

    await incident.save();
    await incident.populate(POPULATE_SERVICE);
    return res.json(incident);
  } catch (err) {
    return next(err);
  }
}

// POST /api/incidents/:id/timeline
async function addTimelineNote(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid incident ID' });
    }

    const noteText = extractNoteText(req.body);
    if (!noteText) {
      return res
        .status(400)
        .json({ message: 'Timeline note message is required' });
    }

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    if (!incident.canAddTimelineNote()) {
      return res
        .status(400)
        .json({ message: 'Cannot add timeline notes to a Resolved incident' });
    }

    const nextStatus = req.body.status || incident.status;

    incident.timelineNotes.push({
      status: nextStatus,
      message: noteText,
      createdAt: req.body.createdAt || new Date(),
    });

    incident.status = nextStatus;

    await incident.save();
    await incident.populate(POPULATE_SERVICE);
    return res.status(201).json(incident);
  } catch (err) {
    return next(err);
  }
}

// DELETE /api/incidents/:id
async function deleteIncident(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid incident ID' });
    }

    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: 'Incident not found' });
    }

    return res.json({ message: 'Incident deleted', incident });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addTimelineNote,
  deleteIncident,
};
