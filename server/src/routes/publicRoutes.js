const express = require('express');
const {
  getPublicStats,
  getPublicRepository,
  getPublicSettings,
  submitContactInquiry,
} = require('../controllers/publicController');

const router = express.Router();

router.get('/stats', getPublicStats);
router.get('/repository', getPublicRepository);
router.get('/settings', getPublicSettings);
router.post('/contact', submitContactInquiry);

module.exports = router;
