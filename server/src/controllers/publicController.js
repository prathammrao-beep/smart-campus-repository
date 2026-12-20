const Project = require('../models/Project');
const User = require('../models/User');
const Settings = require('../models/Settings');
const ContactInquiry = require('../models/ContactInquiry');
const { notifyAllAdmins } = require('../services/notificationService');

const getPublicStats = async (_req, res, next) => {
  try {
    const [totalProjects, approvedProjects, archivedProjects, totalStudents, departments] =
      await Promise.all([
        Project.countDocuments(),
        Project.countDocuments({ status: 'approved' }),
        Project.countDocuments({ isArchived: true }),
        User.countDocuments({ role: 'student', isActive: true }),
        Project.distinct('department', { status: 'approved' }),
      ]);

    const downloadsAgg = await Project.aggregate([
      { $group: { _id: null, totalDownloads: { $sum: '$downloadsCount' } } },
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalProjects,
        approvedProjects,
        archivedProjects,
        totalStudents,
        departmentsActive: departments.length || 1,
        totalDownloads: downloadsAgg[0]?.totalDownloads || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getPublicRepository = async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 6, 12);
    const projects = await Project.find({ status: 'approved', isArchived: false })
      .select(
        'title abstract department academicYear category techStack keywords isFeatured viewsCount downloadsCount createdAt submittedBy'
      )
      .populate('submittedBy', 'fullName department academicYear')
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(limit);

    res.status(200).json({
      success: true,
      projects,
    });
  } catch (err) {
    next(err);
  }
};

const getPublicSettings = async (_req, res, next) => {
  try {
    const settings = await Settings.getGlobal();
    res.status(200).json({
      success: true,
      settings: {
        institutionName: settings.institutionName,
        institutionSubtitle: settings.institutionSubtitle,
        tagline: settings.tagline,
        contactEmail: settings.contactEmail,
        contactPhone: settings.contactPhone,
        address: settings.address,
        departments: settings.departments,
        academicYears: settings.academicYears,
        categories: settings.categories,
        maxFileSizeMb: settings.maxFileSizeMb,
        allowedExtensions: settings.allowedExtensions,
      },
    });
  } catch (err) {
    next(err);
  }
};

const submitContactInquiry = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all contact form fields.',
      });
    }

    const inquiry = await ContactInquiry.create({ name, email, subject, message });

    await notifyAllAdmins({
      type: 'contact',
      title: `New Contact Inquiry: ${subject}`,
      message: `${name} (${email}) sent a message via the landing page.`,
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for reaching out! Our repository team will respond shortly.',
      inquiry,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPublicStats,
  getPublicRepository,
  getPublicSettings,
  submitContactInquiry,
};
