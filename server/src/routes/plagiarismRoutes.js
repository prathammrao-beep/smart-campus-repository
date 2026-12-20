const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  getPlagiarismAlerts,
  scanSingleProject,
  scanAllProjects,
  markAlertReviewed,
} = require('../controllers/plagiarismController');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/', getPlagiarismAlerts);
router.post('/scan-all', scanAllProjects);
router.post('/scan/:id', scanSingleProject);
router.patch('/:id/review', markAlertReviewed);

module.exports = router;
