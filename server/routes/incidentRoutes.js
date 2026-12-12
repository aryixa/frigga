const express = require('express');
const {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addTimelineNote,
  deleteIncident,
} = require('../controllers/incidentController');

const router = express.Router();

router.get('/', getIncidents);
router.get('/:id', getIncidentById);
router.post('/', createIncident);
router.patch('/:id', updateIncident);
router.put('/:id', updateIncident);
router.post('/:id/timeline', addTimelineNote);
router.delete('/:id', deleteIncident);

module.exports = router;
