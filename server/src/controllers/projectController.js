const path = require('path');
const Project = require('../models/Project');
const Settings = require('../models/Settings');
const { extractTextFromBuffer } = require('../services/documentExtractor');
const { storeDocument, deleteDocument, getLocalFilePath } = require('../services/storageService');
const { checkPlagiarism } = require('../services/plagiarismService');
const { createNotification, notifyAllAdmins } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');
const { emitToRole, emitToUser, emitToAll } = require('../services/socketService');

const parseList = (val) => {
  if (Array.isArray(val)) return val.map((x) => String(x).trim()).filter(Boolean);
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed.map((x) => String(x).trim()).filter(Boolean) : [];
      } catch (_e) {
        // Fallback to comma split
      }
    }
    return trimmed
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return [];
};

const parseTeamMembers = (val) => {
  if (!val) return [];
  let arr = val;
  if (typeof val === 'string') {
    try {
      arr = JSON.parse(val);
    } catch (_e) {
      return [];
    }
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((m) => m && typeof m.name === 'string' && m.name.trim())
    .map((m) => ({
      name: m.name.trim(),
      usn: (m.usn || '').trim().toUpperCase(),
      role: (m.role || 'Contributor').trim(),
    }));
};

const buildSearchFilter = (query) => {
  const filter = {};
  const { search, status, department, academicYear, category, riskLevel, archived } = query;

  if (department) filter.department = department;
  if (academicYear) filter.academicYear = academicYear;
  if (category) filter.category = category;
  if (riskLevel) filter['similarity.riskLevel'] = riskLevel;

  if (archived === 'true') filter.isArchived = true;
  else if (archived === 'false') filter.isArchived = false;

  if (status) {
    if (status.includes(',')) {
      filter.status = { $in: status.split(',').map((s) => s.trim()) };
    } else {
      filter.status = status;
    }
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { title: regex },
      { abstract: regex },
      { keywords: regex },
      { techStack: regex },
      { department: regex },
      { category: regex },
      { supervisorName: regex },
    ];
  }

  return filter;
};

const precheckSimilarity = async (req, res, next) => {
  try {
    const { title = '', abstract = '', keywords = '', excludeId } = req.body;
    let extractedText = '';
    let wordCount = 0;
    let extractionWarning = null;

    if (req.file) {
      const ext = await extractTextFromBuffer(req.file.buffer, req.file.originalname);
      extractedText = ext.text;
      wordCount = ext.wordCount;
      extractionWarning = ext.warning;
    }

    if (!title && !abstract && !extractedText) {
      return res.status(400).json({
        success: false,
        message: 'Provide a project title, abstract, or document to run a similarity pre-check.',
      });
    }

    const result = await checkPlagiarism(
      {
        title,
        abstract,
        keywords: parseList(keywords),
        extractedText,
      },
      excludeId || null
    );

    res.status(200).json({
      success: true,
      similarity: result,
      wordCount,
      extractionWarning,
    });
  } catch (err) {
    next(err);
  }
};

const createProject = async (req, res, next) => {
  try {
    const {
      title,
      abstract,
      keywords,
      department,
      course,
      academicYear,
      semester,
      category,
      techStack,
      supervisorName,
      teamMembers,
      repoUrl,
      demoUrl,
    } = req.body;

    if (!title || !abstract || !category) {
      return res.status(400).json({
        success: false,
        message: 'Project title, abstract, and category are required.',
      });
    }

    let documentMeta = { storageProvider: 'none' };
    let extractedText = '';
    let wordCount = 0;
    let extractionWarning = null;

    if (req.file) {
      const extraction = await extractTextFromBuffer(req.file.buffer, req.file.originalname);
      extractedText = extraction.text;
      wordCount = extraction.wordCount;
      extractionWarning = extraction.warning;
      documentMeta = await storeDocument(req.file);
    }

    const parsedKeywords = parseList(keywords);
    const parsedTechStack = parseList(techStack);
    const parsedTeam = parseTeamMembers(teamMembers);

    // Run TF-IDF + cosine similarity plagiarism screening automatically
    const similarityResult = await checkPlagiarism({
      title,
      abstract,
      keywords: parsedKeywords,
      extractedText,
    });

    const project = await Project.create({
      title: title.trim(),
      abstract: abstract.trim(),
      keywords: parsedKeywords,
      department: department || req.user.department || 'Computer Science & Engineering',
      course: course || req.user.course || 'B.E.',
      academicYear: academicYear || req.user.academicYear || '2025-26',
      semester: Number(semester) || req.user.semester || 8,
      category: category.trim(),
      techStack: parsedTechStack,
      supervisorName: (supervisorName || '').trim(),
      teamMembers: parsedTeam,
      repoUrl: (repoUrl || '').trim(),
      demoUrl: (demoUrl || '').trim(),
      submittedBy: req.user._id,
      status: 'pending',
      document: documentMeta,
      extractedText,
      wordCount,
      similarity: {
        score: similarityResult.score,
        riskLevel: similarityResult.riskLevel,
        flagged: similarityResult.flagged,
        matches: similarityResult.matches,
        checkedAt: similarityResult.checkedAt,
        reviewedByAdmin: false,
      },
      history: [
        {
          action: 'Project Submitted',
          actor: req.user._id,
          actorName: req.user.fullName,
          actorRole: req.user.role,
          note: req.file
            ? `Uploaded ${req.file.originalname} (${wordCount} words extracted). Similarity: ${similarityResult.score}%.`
            : `Submitted without document attachment. Similarity: ${similarityResult.score}%.`,
          statusFrom: '',
          statusTo: 'pending',
        },
      ],
      submittedAt: new Date(),
    });

    const populated = await Project.findById(project._id).populate(
      'submittedBy',
      'fullName usn email department academicYear'
    );

    // Notify admins immediately
    await notifyAllAdmins({
      type: similarityResult.flagged ? 'plagiarism_alert' : 'submission',
      title: similarityResult.flagged
        ? `Plagiarism Alert (${similarityResult.score}%): ${project.title}`
        : `New Project Submission: ${project.title}`,
      message: `${req.user.fullName} (${req.user.usn || 'Student'}) submitted "${project.title}" in ${project.department}.${
        similarityResult.flagged ? ` Similarity score flagged as ${similarityResult.riskLevel.toUpperCase()}.` : ''
      }`,
      relatedProject: project._id,
      relatedUser: req.user._id,
    });

    await createNotification({
      recipient: req.user._id,
      type: 'submission',
      title: 'Project Submitted Successfully',
      message: `Your project "${project.title}" has been queued for admin review (similarity score: ${similarityResult.score}%).`,
      relatedProject: project._id,
    });

    await logActivity({
      actor: req.user,
      action: 'PROJECT_SUBMITTED',
      entityType: 'project',
      entityId: project._id,
      summary: `${req.user.fullName} submitted "${project.title}" (similarity ${similarityResult.score}%).`,
    });

    emitToRole('admin', 'project:created', populated);
    emitToRole('admin', 'dashboard:refresh', { reason: 'project_created' });
    emitToUser(req.user._id, 'project:updated', populated);

    res.status(201).json({
      success: true,
      message: extractionWarning
        ? `Project submitted! Note: ${extractionWarning}`
        : 'Project submitted and screened for similarity successfully.',
      project: populated,
      similarity: similarityResult,
    });
  } catch (err) {
    next(err);
  }
};

const getProjects = async (req, res, next) => {
  try {
    const filter = buildSearchFilter(req.query);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    let sort = { createdAt: -1 };
    if (req.query.sort === 'oldest') sort = { createdAt: 1 };
    if (req.query.sort === 'similarity') sort = { 'similarity.score': -1 };
    if (req.query.sort === 'title') sort = { title: 1 };
    if (req.query.sort === 'downloads') sort = { downloadsCount: -1 };

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .populate('submittedBy', 'fullName usn email department academicYear')
        .populate('review.reviewedBy', 'fullName email')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Project.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      projects,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getRepositoryProjects = async (req, res, next) => {
  try {
    const filter = buildSearchFilter({ ...req.query });
    // Repository exposes only approved projects (plus archived if admin requests)
    if (req.user.role === 'student') {
      filter.status = 'approved';
      filter.isArchived = false;
    } else if (!req.query.status) {
      filter.status = { $in: ['approved', 'archived'] };
      if (req.query.archived === undefined) filter.isArchived = false;
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(60, Math.max(1, Number(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    let sort = { isFeatured: -1, createdAt: -1 };
    if (req.query.sort === 'downloads') sort = { downloadsCount: -1 };
    if (req.query.sort === 'views') sort = { viewsCount: -1 };
    if (req.query.sort === 'title') sort = { title: 1 };
    if (req.query.sort === 'oldest') sort = { createdAt: 1 };

    const [projects, total] = await Promise.all([
      Project.find(filter)
        .populate('submittedBy', 'fullName usn department academicYear')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Project.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      projects,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getMyProjects = async (req, res, next) => {
  try {
    const filter = { submittedBy: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const projects = await Project.find(filter)
      .populate('submittedBy', 'fullName usn email department academicYear')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      projects,
    });
  } catch (err) {
    next(err);
  }
};

const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('submittedBy', 'fullName usn email department course semester academicYear phone')
      .populate('review.reviewedBy', 'fullName email designation')
      .populate('archivedBy', 'fullName email');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    const isOwner = project.submittedBy?._id?.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isPublicApproved = project.status === 'approved' && !project.isArchived;

    if (!isAdmin && !isOwner && !isPublicApproved) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this project.',
      });
    }

    // Track repository views when viewed by someone other than the author
    if (!isOwner && isPublicApproved) {
      project.viewsCount += 1;
      await project.save({ validateBeforeSave: false });
    }

    res.status(200).json({
      success: true,
      project,
    });
  } catch (err) {
    next(err);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id).select('+extractedText');
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    const isOwner = project.submittedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this project.',
      });
    }

    if (!isAdmin && !['pending', 'revision_required'].includes(project.status)) {
      return res.status(400).json({
        success: false,
        message: 'Only pending or revision-required projects can be edited by students.',
      });
    }

    const updatable = [
      'title',
      'abstract',
      'department',
      'course',
      'academicYear',
      'semester',
      'category',
      'supervisorName',
      'repoUrl',
      'demoUrl',
    ];

    let textChanged = false;
    for (const field of updatable) {
      if (req.body[field] !== undefined) {
        if (['title', 'abstract'].includes(field)) textChanged = true;
        project[field] = field === 'semester' ? Number(req.body[field]) : req.body[field];
      }
    }

    if (req.body.keywords !== undefined) {
      project.keywords = parseList(req.body.keywords);
      textChanged = true;
    }
    if (req.body.techStack !== undefined) {
      project.techStack = parseList(req.body.techStack);
    }
    if (req.body.teamMembers !== undefined) {
      project.teamMembers = parseTeamMembers(req.body.teamMembers);
    }

    if (req.file) {
      const oldDoc = project.document?.toObject?.();
      const extraction = await extractTextFromBuffer(req.file.buffer, req.file.originalname);
      const stored = await storeDocument(req.file);
      project.document = stored;
      project.extractedText = extraction.text;
      project.wordCount = extraction.wordCount;
      textChanged = true;
      if (oldDoc && oldDoc.storageProvider !== 'none') {
        await deleteDocument(oldDoc);
      }
    }

    const wasRevision = project.status === 'revision_required';
    const previousStatus = project.status;
    if (!isAdmin && wasRevision) {
      project.status = 'pending';
      project.revisionCount += 1;
    }

    if (textChanged) {
      const sim = await checkPlagiarism(
        {
          title: project.title,
          abstract: project.abstract,
          keywords: project.keywords,
          extractedText: project.extractedText,
        },
        project._id
      );
      project.similarity = {
        ...project.similarity?.toObject?.(),
        score: sim.score,
        riskLevel: sim.riskLevel,
        flagged: sim.flagged,
        matches: sim.matches,
        checkedAt: sim.checkedAt,
        reviewedByAdmin: false,
      };
    }

    project.history.push({
      action: !isAdmin && wasRevision ? 'Revised & Resubmitted' : 'Project Updated',
      actor: req.user._id,
      actorName: req.user.fullName,
      actorRole: req.user.role,
      note: req.body.resubmitNote || (req.file ? `Updated document to ${req.file.originalname}.` : 'Metadata updated.'),
      statusFrom: previousStatus,
      statusTo: project.status,
    });

    await project.save();

    const populated = await Project.findById(project._id).populate(
      'submittedBy',
      'fullName usn email department academicYear'
    );

    if (!isAdmin && wasRevision) {
      await notifyAllAdmins({
        type: 'submission',
        title: `Project Resubmitted: ${project.title}`,
        message: `${req.user.fullName} submitted Revision #${project.revisionCount} for "${project.title}".`,
        relatedProject: project._id,
        relatedUser: req.user._id,
      });
    }

    await logActivity({
      actor: req.user,
      action: !isAdmin && wasRevision ? 'PROJECT_RESUBMITTED' : 'PROJECT_UPDATED',
      entityType: 'project',
      entityId: project._id,
      summary: `${req.user.fullName} updated "${project.title}".`,
    });

    emitToRole('admin', 'project:updated', populated);
    emitToRole('admin', 'dashboard:refresh', { reason: 'project_updated' });
    emitToUser(project.submittedBy, 'project:updated', populated);
    if (project.status === 'approved') {
      emitToAll('repository:updated', populated);
    }

    res.status(200).json({
      success: true,
      message:
        !isAdmin && wasRevision
          ? 'Revision resubmitted successfully for admin review!'
          : 'Project updated successfully.',
      project: populated,
    });
  } catch (err) {
    next(err);
  }
};

const reviewProject = async (req, res, next) => {
  try {
    const { decision, feedback = '', rubricScores } = req.body;
    const validDecisions = ['under_review', 'approved', 'rejected', 'revision_required'];

    if (!validDecisions.includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be one of: under_review, approved, rejected, or revision_required.',
      });
    }

    if (['rejected', 'revision_required'].includes(decision) && !feedback.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide feedback explaining the rejection or requested revisions.',
      });
    }

    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    const previousStatus = project.status;
    project.status = decision;
    if (decision === 'approved') {
      project.isArchived = false;
    }

    const nextReview = {
      reviewedBy: req.user._id,
      reviewerName: req.user.fullName,
      reviewedAt: new Date(),
      feedback: feedback.trim(),
      decision,
    };
    if (rubricScores && typeof rubricScores === 'object' && Object.keys(rubricScores).length > 0) {
      nextReview.rubricScores = {
        originality: Number(rubricScores.originality),
        technicalDepth: Number(rubricScores.technicalDepth),
        documentation: Number(rubricScores.documentation),
        impact: Number(rubricScores.impact),
      };
    } else if (
      project.review?.rubricScores &&
      typeof project.review.rubricScores.originality === 'number'
    ) {
      nextReview.rubricScores = project.review.rubricScores.toObject
        ? project.review.rubricScores.toObject()
        : project.review.rubricScores;
    }
    project.review = nextReview;

    const actionLabels = {
      under_review: 'Marked Under Review',
      approved: 'Project Approved',
      rejected: 'Project Rejected',
      revision_required: 'Revision Requested',
    };

    project.history.push({
      action: actionLabels[decision],
      actor: req.user._id,
      actorName: req.user.fullName,
      actorRole: 'admin',
      note: feedback.trim() || `Status updated to ${decision}.`,
      statusFrom: previousStatus,
      statusTo: decision,
    });

    await project.save();

    const populated = await Project.findById(project._id)
      .populate('submittedBy', 'fullName usn email department academicYear')
      .populate('review.reviewedBy', 'fullName email');

    const notifMap = {
      approved: {
        type: 'approval',
        title: `Project Approved: ${project.title}`,
        message: `Congratulations! Your project has been approved and published in the Smart Campus Repository.${
          feedback.trim() ? ` Feedback: ${feedback.trim()}` : ''
        }`,
      },
      rejected: {
        type: 'rejection',
        title: `Project Rejected: ${project.title}`,
        message: `Your project was rejected during review. Reason: ${feedback.trim()}`,
      },
      revision_required: {
        type: 'revision',
        title: `Revision Required: ${project.title}`,
        message: `The reviewer requested revisions before approval. Notes: ${feedback.trim()}`,
      },
      under_review: {
        type: 'system',
        title: `Project Under Review: ${project.title}`,
        message: `${req.user.fullName} has started reviewing your project.`,
      },
    };

    await createNotification({
      recipient: project.submittedBy,
      ...notifMap[decision],
      relatedProject: project._id,
      relatedUser: req.user._id,
    });

    await logActivity({
      actor: req.user,
      action: `PROJECT_${decision.toUpperCase()}`,
      entityType: 'project',
      entityId: project._id,
      summary: `${req.user.fullName} marked "${project.title}" as ${decision.replace('_', ' ')}.`,
    });

    emitToRole('admin', 'project:updated', populated);
    emitToRole('admin', 'dashboard:refresh', { reason: `project_${decision}` });
    emitToUser(project.submittedBy, 'project:status_changed', {
      project: populated,
      decision,
      feedback: feedback.trim(),
    });
    if (decision === 'approved' || previousStatus === 'approved') {
      emitToAll('repository:updated', { action: decision, project: populated });
    }

    res.status(200).json({
      success: true,
      message: `${actionLabels[decision]} successfully.`,
      project: populated,
    });
  } catch (err) {
    next(err);
  }
};

const archiveProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const previousStatus = project.status;
    project.previousStatus = previousStatus !== 'archived' ? previousStatus : project.previousStatus || 'approved';
    project.status = 'archived';
    project.isArchived = true;
    project.archivedAt = new Date();
    project.archivedBy = req.user._id;
    project.archiveReason = (req.body.reason || 'Moved to long-term institutional archive').trim();

    project.history.push({
      action: 'Project Archived',
      actor: req.user._id,
      actorName: req.user.fullName,
      actorRole: 'admin',
      note: project.archiveReason,
      statusFrom: previousStatus,
      statusTo: 'archived',
    });

    await project.save();

    const populated = await Project.findById(project._id).populate(
      'submittedBy',
      'fullName usn email department academicYear'
    );

    await createNotification({
      recipient: project.submittedBy,
      type: 'archive',
      title: `Project Archived: ${project.title}`,
      message: `Your project has been preserved in the institutional archive. Reason: ${project.archiveReason}`,
      relatedProject: project._id,
    });

    await logActivity({
      actor: req.user,
      action: 'PROJECT_ARCHIVED',
      entityType: 'archive',
      entityId: project._id,
      summary: `Archived "${project.title}" (${project.academicYear}).`,
    });

    emitToRole('admin', 'project:updated', populated);
    emitToRole('admin', 'dashboard:refresh', { reason: 'project_archived' });
    emitToUser(project.submittedBy, 'project:status_changed', { project: populated, decision: 'archived' });
    emitToAll('repository:updated', { action: 'archived', projectId: project._id });

    res.status(200).json({
      success: true,
      message: 'Project moved to archive successfully.',
      project: populated,
    });
  } catch (err) {
    next(err);
  }
};

const restoreProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const restoreTo = project.previousStatus || 'approved';
    project.status = restoreTo;
    project.isArchived = false;
    project.archivedAt = undefined;
    project.archivedBy = undefined;
    project.archiveReason = '';

    project.history.push({
      action: 'Restored from Archive',
      actor: req.user._id,
      actorName: req.user.fullName,
      actorRole: 'admin',
      note: `Restored project back to ${restoreTo} status.`,
      statusFrom: 'archived',
      statusTo: restoreTo,
    });

    await project.save();

    const populated = await Project.findById(project._id).populate(
      'submittedBy',
      'fullName usn email department academicYear'
    );

    await createNotification({
      recipient: project.submittedBy,
      type: 'restore',
      title: `Project Restored: ${project.title}`,
      message: `Your project has been restored from the archive to "${restoreTo}" status.`,
      relatedProject: project._id,
    });

    await logActivity({
      actor: req.user,
      action: 'PROJECT_RESTORED',
      entityType: 'archive',
      entityId: project._id,
      summary: `Restored "${project.title}" from archive to ${restoreTo}.`,
    });

    emitToRole('admin', 'project:updated', populated);
    emitToRole('admin', 'dashboard:refresh', { reason: 'project_restored' });
    emitToAll('repository:updated', { action: 'restored', project: populated });

    res.status(200).json({
      success: true,
      message: `Project restored to ${restoreTo} status.`,
      project: populated,
    });
  } catch (err) {
    next(err);
  }
};

const batchArchiveByYear = async (req, res, next) => {
  try {
    const { academicYear, reason = 'Batch academic year archiving' } = req.body;
    if (!academicYear) {
      return res.status(400).json({
        success: false,
        message: 'Please select an academic year to archive.',
      });
    }

    const targets = await Project.find({
      academicYear,
      status: 'approved',
      isArchived: false,
    });

    if (targets.length === 0) {
      return res.status(200).json({
        success: true,
        count: 0,
        message: `No active approved projects found for ${academicYear}.`,
      });
    }

    for (const p of targets) {
      p.previousStatus = p.status;
      p.status = 'archived';
      p.isArchived = true;
      p.archivedAt = new Date();
      p.archivedBy = req.user._id;
      p.archiveReason = reason;
      p.history.push({
        action: 'Batch Archived',
        actor: req.user._id,
        actorName: req.user.fullName,
        actorRole: 'admin',
        note: reason,
        statusFrom: 'approved',
        statusTo: 'archived',
      });
      await p.save();
    }

    await logActivity({
      actor: req.user,
      action: 'BATCH_ARCHIVE',
      entityType: 'archive',
      summary: `Batch archived ${targets.length} project(s) from ${academicYear}.`,
    });

    emitToRole('admin', 'dashboard:refresh', { reason: 'batch_archive' });
    emitToAll('repository:updated', { action: 'batch_archive', academicYear });

    res.status(200).json({
      success: true,
      count: targets.length,
      message: `Archived ${targets.length} approved project(s) for academic year ${academicYear}.`,
    });
  } catch (err) {
    next(err);
  }
};

const toggleFeatureProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }
    project.isFeatured = !project.isFeatured;
    await project.save({ validateBeforeSave: false });

    emitToAll('repository:updated', { action: 'feature', projectId: project._id });
    res.status(200).json({
      success: true,
      message: project.isFeatured ? 'Project featured in repository.' : 'Project removed from featured list.',
      isFeatured: project.isFeatured,
    });
  } catch (err) {
    next(err);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const isOwner = project.submittedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this project.',
      });
    }

    if (!isAdmin && project.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Students can only withdraw projects that are still pending review.',
      });
    }

    await deleteDocument(project.document);
    await Project.deleteOne({ _id: project._id });

    await logActivity({
      actor: req.user,
      action: 'PROJECT_DELETED',
      entityType: 'project',
      entityId: project._id,
      summary: `${req.user.fullName} deleted project "${project.title}".`,
    });

    emitToRole('admin', 'project:deleted', { id: project._id });
    emitToRole('admin', 'dashboard:refresh', { reason: 'project_deleted' });
    emitToUser(project.submittedBy, 'project:deleted', { id: project._id });

    res.status(200).json({
      success: true,
      message: 'Project deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

const downloadProjectDocument = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project || !project.document || project.document.storageProvider === 'none') {
      return res.status(404).json({
        success: false,
        message: 'No document is attached to this project.',
      });
    }

    const isOwner = project.submittedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isApproved = project.status === 'approved' && !project.isArchived;

    if (!isAdmin && !isOwner) {
      if (!isApproved) {
        return res.status(403).json({
          success: false,
          message: 'You are not permitted to download this document.',
        });
      }
      const settings = await Settings.getGlobal();
      if (!settings.allowStudentDownloads) {
        return res.status(403).json({
          success: false,
          message: 'Repository downloads are currently disabled by the administrator.',
        });
      }
    }

    project.downloadsCount += 1;
    await project.save({ validateBeforeSave: false });

    if (project.document.storageProvider === 'cloudinary' && project.document.url) {
      return res.redirect(project.document.url);
    }

    const filePath = getLocalFilePath(project.document.localFilename);
    if (!filePath) {
      return res.status(404).json({
        success: false,
        message: 'Stored document file could not be found on the server.',
      });
    }

    const downloadName = project.document.originalName || `${path.basename(filePath)}`;
    res.download(filePath, downloadName);
  } catch (err) {
    next(err);
  }
};

module.exports = {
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
};
