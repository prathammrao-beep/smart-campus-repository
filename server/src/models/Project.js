const mongoose = require('mongoose');
const { PROJECT_STATUSES } = require('../config/constants');

const teamMemberSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, required: true },
    usn: { type: String, trim: true, uppercase: true, default: '' },
    role: { type: String, trim: true, default: 'Contributor' },
  },
  { _id: false }
);

const similarityMatchSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
    title: { type: String, default: '' },
    authorName: { type: String, default: '' },
    authorUsn: { type: String, default: '' },
    department: { type: String, default: '' },
    academicYear: { type: String, default: '' },
    score: { type: Number, default: 0 },
    matchedTerms: [{ type: String }],
    snippet: { type: String, default: '' },
  },
  { _id: false }
);

const historyEntrySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    actorName: { type: String, default: 'System' },
    actorRole: { type: String, default: 'system' },
    note: { type: String, default: '' },
    statusFrom: { type: String, default: '' },
    statusTo: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    abstract: {
      type: String,
      required: [true, 'Project abstract is required'],
      trim: true,
      maxlength: [4000, 'Abstract cannot exceed 4000 characters'],
    },
    keywords: [{ type: String, trim: true }],
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
    },
    course: {
      type: String,
      trim: true,
      default: 'B.E.',
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'],
      trim: true,
    },
    semester: {
      type: Number,
      min: 1,
      max: 10,
      default: 8,
    },
    category: {
      type: String,
      required: [true, 'Project category/domain is required'],
      trim: true,
    },
    techStack: [{ type: String, trim: true }],
    supervisorName: {
      type: String,
      trim: true,
      default: '',
    },
    teamMembers: [teamMemberSchema],
    repoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    demoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'pending',
    },
    previousStatus: {
      type: String,
      default: '',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    archivedAt: { type: Date },
    archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    archiveReason: { type: String, default: '' },
    document: {
      originalName: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      size: { type: Number, default: 0 },
      storageProvider: {
        type: String,
        enum: ['cloudinary', 'local', 'none'],
        default: 'none',
      },
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
      localFilename: { type: String, default: '' },
      uploadedAt: { type: Date },
    },
    extractedText: {
      type: String,
      default: '',
      select: false,
    },
    wordCount: {
      type: Number,
      default: 0,
    },
    similarity: {
      score: { type: Number, default: 0 },
      riskLevel: {
        type: String,
        enum: ['low', 'moderate', 'high'],
        default: 'low',
      },
      flagged: { type: Boolean, default: false },
      matches: [similarityMatchSchema],
      checkedAt: { type: Date },
      reviewedByAdmin: { type: Boolean, default: false },
      reviewNote: { type: String, default: '' },
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      reviewedAt: { type: Date },
    },
    review: {
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      reviewerName: { type: String, default: '' },
      reviewedAt: { type: Date },
      feedback: { type: String, default: '' },
      decision: { type: String, default: '' },
      rubricScores: {
        originality: { type: Number, min: 0, max: 10 },
        technicalDepth: { type: Number, min: 0, max: 10 },
        documentation: { type: Number, min: 0, max: 10 },
        impact: { type: Number, min: 0, max: 10 },
      },
    },
    revisionCount: { type: Number, default: 0 },
    history: [historyEntrySchema],
    viewsCount: { type: Number, default: 0 },
    downloadsCount: { type: Number, default: 0 },
    submittedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

projectSchema.index({ status: 1, isArchived: 1, department: 1, academicYear: 1 });
projectSchema.index({ submittedBy: 1, createdAt: -1 });
projectSchema.index({ 'similarity.flagged': 1, 'similarity.score': -1 });
projectSchema.index({
  title: 'text',
  abstract: 'text',
  keywords: 'text',
  techStack: 'text',
  category: 'text',
  department: 'text',
});

module.exports = mongoose.model('Project', projectSchema);
