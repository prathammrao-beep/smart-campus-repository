const Settings = require('../models/Settings');
const ContactInquiry = require('../models/ContactInquiry');
const { getDBStatus } = require('../config/db');
const { getStorageProvider, hasCloudinaryCredentials } = require('../config/cloudinary');
const { logActivity } = require('../services/activityService');

const getSettings = async (_req, res, next) => {
  try {
    const settings = await Settings.getGlobal();
    res.status(200).json({
      success: true,
      settings,
      system: {
        database: getDBStatus(),
        storageProvider: getStorageProvider(),
        cloudinaryConfigured: hasCloudinaryCredentials(),
        nodeEnv: process.env.NODE_ENV || 'development',
      },
    });
  } catch (err) {
    next(err);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const settings = await Settings.getGlobal();
    const allowed = [
      'institutionName',
      'institutionSubtitle',
      'tagline',
      'contactEmail',
      'contactPhone',
      'address',
      'plagiarismWarningThreshold',
      'plagiarismHighThreshold',
      'autoFlagDuplicates',
      'allowStudentDownloads',
      'maxFileSizeMb',
      'departments',
      'academicYears',
      'categories',
      'realtimeNotificationsEnabled',
      'emailNotificationsEnabled',
    ];

    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        settings[field] = req.body[field];
      }
    }

    if (settings.plagiarismHighThreshold <= settings.plagiarismWarningThreshold) {
      return res.status(400).json({
        success: false,
        message: 'High risk threshold must be greater than the warning threshold.',
      });
    }

    await settings.save();

    await logActivity({
      actor: req.user,
      action: 'SETTINGS_UPDATED',
      entityType: 'settings',
      entityId: settings._id,
      summary: `${req.user.fullName} updated repository settings.`,
    });

    res.status(200).json({
      success: true,
      message: 'Settings saved successfully.',
      settings,
    });
  } catch (err) {
    next(err);
  }
};

const getContactInquiries = async (_req, res, next) => {
  try {
    const inquiries = await ContactInquiry.find().sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ success: true, inquiries });
  } catch (err) {
    next(err);
  }
};

const updateInquiryStatus = async (req, res, next) => {
  try {
    const inquiry = await ContactInquiry.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found.' });
    }
    res.status(200).json({ success: true, inquiry });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSettings,
  updateSettings,
  getContactInquiries,
  updateInquiryStatus,
};
