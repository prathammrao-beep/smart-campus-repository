const User = require('../models/User');
const Project = require('../models/Project');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { emitToRole } = require('../services/socketService');

const getStudents = async (req, res, next) => {
  try {
    const {
      search = '',
      department = '',
      academicYear = '',
      status = '',
      page = 1,
      limit = 20,
    } = req.query;

    const filter = { role: 'student' };

    if (department) filter.department = department;
    if (academicYear) filter.academicYear = academicYear;
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { fullName: regex },
        { usn: regex },
        { email: regex },
        { department: regex },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [students, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      User.countDocuments(filter),
    ]);

    // Attach submission counts per student
    const studentIds = students.map((s) => s._id);
    const counts = await Project.aggregate([
      { $match: { submittedBy: { $in: studentIds } } },
      {
        $group: {
          _id: '$submittedBy',
          totalProjects: { $sum: 1 },
          approvedProjects: {
            $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] },
          },
          pendingProjects: {
            $sum: { $cond: [{ $in: ['$status', ['pending', 'under_review']] }, 1, 0] },
          },
        },
      },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c]));

    const enriched = students.map((s) => {
      const stats = countMap.get(s._id.toString()) || {
        totalProjects: 0,
        approvedProjects: 0,
        pendingProjects: 0,
      };
      return { ...s, ...stats };
    });

    res.status(200).json({
      success: true,
      students: enriched,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getStudentById = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student account not found.',
      });
    }

    const projects = await Project.find({ submittedBy: student._id })
      .sort({ createdAt: -1 })
      .select('title status department academicYear category similarity.score similarity.riskLevel submittedAt updatedAt isArchived');

    res.status(200).json({
      success: true,
      student: student.toSafeObject(),
      projects,
    });
  } catch (err) {
    next(err);
  }
};

const createStudent = async (req, res, next) => {
  try {
    const {
      fullName,
      usn,
      email,
      password,
      department,
      course,
      semester,
      academicYear,
      phone,
      bio,
    } = req.body;

    if (!fullName || !email || !password || !usn) {
      return res.status(400).json({
        success: false,
        message: 'Full name, USN / Student ID, email, and temporary password are required.',
      });
    }
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const normalizedUsn = usn.toUpperCase().trim();

    const existing = await User.findOne({
      $or: [{ email: normalizedEmail }, { usn: normalizedUsn }],
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message:
          existing.email === normalizedEmail
            ? 'A user with this email already exists.'
            : 'A student with this USN / Student ID already exists.',
      });
    }

    const student = await User.create({
      fullName: fullName.trim(),
      usn: normalizedUsn,
      email: normalizedEmail,
      password,
      role: 'student',
      isActive: true,
      department: department || 'Computer Science & Engineering',
      course: course || 'B.E.',
      semester: Number(semester) || 6,
      academicYear: academicYear || '2025-26',
      phone: phone || '',
      bio: bio || '',
      createdBy: req.user._id,
    });

    await createNotification({
      recipient: student._id,
      type: 'student_created',
      title: "Welcome to IT'S TIME Smart Campus Repository",
      message: `Your student account (${student.usn}) has been activated by ${req.user.fullName}.`,
      relatedUser: req.user._id,
    });

    await logActivity({
      actor: req.user,
      action: 'STUDENT_CREATED',
      entityType: 'user',
      entityId: student._id,
      summary: `Created student account for ${student.fullName} (${student.usn}).`,
    });

    emitToRole('admin', 'student:updated', { action: 'created', student: student.toSafeObject() });
    emitToRole('admin', 'dashboard:refresh', { reason: 'student_created' });

    res.status(201).json({
      success: true,
      message: 'Student account created successfully.',
      student: student.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

const updateStudent = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student account not found.',
      });
    }

    const allowed = [
      'fullName',
      'usn',
      'email',
      'department',
      'course',
      'semester',
      'academicYear',
      'phone',
      'bio',
      'isActive',
    ];

    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        if (field === 'email') student.email = req.body.email.toLowerCase().trim();
        else if (field === 'usn') student.usn = req.body.usn.toUpperCase().trim();
        else if (field === 'semester') student.semester = Number(req.body.semester);
        else student[field] = req.body[field];
      }
    }

    if (req.body.password && req.body.password.length >= 8) {
      student.password = req.body.password;
    }

    await student.save();

    await logActivity({
      actor: req.user,
      action: 'STUDENT_UPDATED',
      entityType: 'user',
      entityId: student._id,
      summary: `Updated student record for ${student.fullName} (${student.usn}).`,
    });

    emitToRole('admin', 'student:updated', { action: 'updated', student: student.toSafeObject() });
    emitToRole('admin', 'dashboard:refresh', { reason: 'student_updated' });

    res.status(200).json({
      success: true,
      message: 'Student details updated successfully.',
      student: student.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

const toggleStudentStatus = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student account not found.',
      });
    }

    student.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !student.isActive;
    await student.save({ validateBeforeSave: false });

    await logActivity({
      actor: req.user,
      action: student.isActive ? 'STUDENT_ACTIVATED' : 'STUDENT_DEACTIVATED',
      entityType: 'user',
      entityId: student._id,
      summary: `${student.isActive ? 'Activated' : 'Deactivated'} account for ${student.fullName} (${student.usn}).`,
    });

    emitToRole('admin', 'student:updated', { action: 'status', student: student.toSafeObject() });
    emitToRole('admin', 'dashboard:refresh', { reason: 'student_status' });

    res.status(200).json({
      success: true,
      message: `Student account ${student.isActive ? 'activated' : 'deactivated'} successfully.`,
      student: student.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

const deleteStudent = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'student' });
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student account not found.',
      });
    }

    const projectCount = await Project.countDocuments({ submittedBy: student._id });
    if (projectCount > 0 && req.query.force !== 'true') {
      return res.status(409).json({
        success: false,
        message: `This student has ${projectCount} submitted project(s). Deactivate the account to preserve academic records, or confirm permanent removal.`,
      });
    }

    await User.deleteOne({ _id: student._id });

    await logActivity({
      actor: req.user,
      action: 'STUDENT_DELETED',
      entityType: 'user',
      entityId: student._id,
      summary: `Deleted student account ${student.fullName} (${student.usn}).`,
    });

    emitToRole('admin', 'student:updated', { action: 'deleted', id: student._id });
    emitToRole('admin', 'dashboard:refresh', { reason: 'student_deleted' });

    res.status(200).json({
      success: true,
      message: 'Student account deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  toggleStudentStatus,
  deleteStudent,
};
