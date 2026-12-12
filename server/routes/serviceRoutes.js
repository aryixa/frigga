const express = require('express');
const {
  getServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
} = require('../controllers/serviceController');
const { requireAdmin, requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/', requireRole('admin', 'engineer'), getServices);
router.get('/:id', requireRole('admin', 'engineer'), getServiceById);
router.post('/', requireAdmin, createService);
router.patch('/:id', requireAdmin, updateService);
router.put('/:id', requireAdmin, updateService);
router.delete('/:id', requireAdmin, deleteService);

module.exports = router;
