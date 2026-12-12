const express = require('express');
const {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  addTimelineNote,
  deleteIncident,
  simulateIncident,
} = require('../controllers/incidentController');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(requireRole('admin', 'engineer'));

router.get('/', getIncidents);
router.post('/simulate', simulateIncident);
router.get('/:id', getIncidentById);
router.post('/', createIncident);
router.patch('/:id', updateIncident);
router.put('/:id', updateIncident);
router.post('/:id/timeline', addTimelineNote);
router.delete('/:id', deleteIncident);

module.exports = router;
