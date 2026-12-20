const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  getAdminDashboard,
  getStudentDashboard,
  getReports,
  exportReportCsv,
} = require('../controllers/analyticsController');

const router = express.Router();

router.use(protect);

router.get('/admin/dashboard', authorize('admin'), getAdminDashboard);
router.get('/student/dashboard', authorize('student'), getStudentDashboard);
router.get('/reports', authorize('admin'), getReports);
router.get('/reports/export', authorize('admin'), exportReportCsv);

module.exports = router;
