const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { uploadDocument } = require('../middleware/upload');
const {
  precheckSimilarity,
  createProject,
  getProjects,
  getRepositoryProjects,
  getMyProjects,
  getProjectById,
  updateProject,
  reviewProject,
  archiveProject,
  restoreProject,
  batchArchiveByYear,
  toggleFeatureProject,
  deleteProject,
  downloadProjectDocument,
} = require('../controllers/projectController');

const router = express.Router();

router.use(protect);

// Student & shared routes
router.get('/repository', getRepositoryProjects);
router.get('/my', authorize('student'), getMyProjects);
router.post('/precheck', uploadDocument.single('document'), precheckSimilarity);
router.post('/', authorize('student'), uploadDocument.single('document'), createProject);

// Admin list & batch archive
router.get('/', authorize('admin'), getProjects);
router.post('/archive/batch', authorize('admin'), batchArchiveByYear);

// Single project routes
router.get('/:id/download', downloadProjectDocument);
router.get('/:id', getProjectById);
router.put('/:id', uploadDocument.single('document'), updateProject);
router.patch('/:id/review', authorize('admin'), reviewProject);
router.patch('/:id/archive', authorize('admin'), archiveProject);
router.patch('/:id/restore', authorize('admin'), restoreProject);
router.patch('/:id/feature', authorize('admin'), toggleFeatureProject);
router.delete('/:id', deleteProject);

module.exports = router;
