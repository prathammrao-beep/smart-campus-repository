const mongoose = require('mongoose');
const {
  DEFAULT_DEPARTMENTS,
  DEFAULT_ACADEMIC_YEARS,
  DEFAULT_CATEGORIES,
} = require('../config/constants');

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    institutionName: {
      type: String,
      default: "IT'S TIME – Smart Campus Repository",
    },
    institutionSubtitle: {
      type: String,
      default: 'Centralized Academic Project Archive & Integrity Suite',
    },
    tagline: {
      type: String,
      default: 'A Smarter Way to Store, Review, Share and Preserve Academic Projects.',
    },
    contactEmail: {
      type: String,
      default: 'repository@itstime.edu',
    },
    contactPhone: {
      type: String,
      default: '+91 80 2678 9000',
    },
    address: {
      type: String,
      default: 'Academic Innovation Block, Smart Campus Avenue, Bengaluru - 560001',
    },
    plagiarismWarningThreshold: {
      type: Number,
      min: 5,
      max: 95,
      default: 25,
    },
    plagiarismHighThreshold: {
      type: Number,
      min: 10,
      max: 100,
      default: 50,
    },
    autoFlagDuplicates: { type: Boolean, default: true },
    allowStudentDownloads: { type: Boolean, default: true },
    maxFileSizeMb: { type: Number, min: 1, max: 50, default: 20 },
    allowedExtensions: {
      type: [String],
      default: ['.pdf', '.docx'],
    },
    departments: {
      type: [String],
      default: DEFAULT_DEPARTMENTS,
    },
    academicYears: {
      type: [String],
      default: DEFAULT_ACADEMIC_YEARS,
    },
    categories: {
      type: [String],
      default: DEFAULT_CATEGORIES,
    },
    realtimeNotificationsEnabled: { type: Boolean, default: true },
    emailNotificationsEnabled: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  }
);

settingsSchema.statics.getGlobal = async function () {
  let doc = await this.findOne({ key: 'global' });
  if (!doc) {
    doc = await this.create({ key: 'global' });
  }
  return doc;
};

module.exports = mongoose.model('Settings', settingsSchema);
