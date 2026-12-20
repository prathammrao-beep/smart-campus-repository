const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  toggleStudentStatus,
  deleteStudent,
} = require('../controllers/studentController');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/', getStudents);
router.get('/:id', getStudentById);
router.post('/', createStudent);
router.put('/:id', updateStudent);
router.patch('/:id/status', toggleStudentStatus);
router.delete('/:id', deleteStudent);

module.exports = router;
