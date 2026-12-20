const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  getSettings,
  updateSettings,
  getContactInquiries,
  updateInquiryStatus,
} = require('../controllers/settingsController');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/', getSettings);
router.put('/', updateSettings);
router.get('/inquiries', getContactInquiries);
router.patch('/inquiries/:id', updateInquiryStatus);

module.exports = router;
