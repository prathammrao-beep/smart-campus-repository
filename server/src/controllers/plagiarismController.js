const Project = require('../models/Project');
const Settings = require('../models/Settings');
const { runScanForProject, classifyRisk } = require('../services/plagiarismService');
const { logActivity } = require('../services/activityService');
const { emitToRole } = require('../services/socketService');

const getPlagiarismAlerts = async (req, res, next) => {
  try {
    const { filter = 'all', search = '' } = req.query;
    const settings = await Settings.getGlobal();

    const query = {};
    if (filter === 'flagged') query['similarity.flagged'] = true;
    else if (filter === 'high') query['similarity.riskLevel'] = 'high';
    else if (filter === 'moderate') query['similarity.riskLevel'] = 'moderate';
    else if (filter === 'unreviewed') {
      query['similarity.flagged'] = true;
      query['similarity.reviewedByAdmin'] = false;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ title: regex }, { department: regex }, { category: regex }];
    }

    const projects = await Project.find(query)
      .populate('submittedBy', 'fullName usn email department academicYear')
      .populate('similarity.reviewedBy', 'fullName')
      .sort({ 'similarity.score': -1, updatedAt: -1 });

    const stats = {
      totalScanned: await Project.countDocuments({ 'similarity.checkedAt': { $exists: true } }),
      flaggedCount: await Project.countDocuments({ 'similarity.flagged': true }),
      highRiskCount: await Project.countDocuments({ 'similarity.riskLevel': 'high' }),
      moderateRiskCount: await Project.countDocuments({ 'similarity.riskLevel': 'moderate' }),
      unreviewedAlerts: await Project.countDocuments({
        'similarity.flagged': true,
        'similarity.reviewedByAdmin': false,
      }),
      thresholds: {
        warning: settings.plagiarismWarningThreshold,
        high: settings.plagiarismHighThreshold,
      },
    };

    res.status(200).json({
      success: true,
      stats,
      projects,
    });
  } catch (err) {
    next(err);
  }
};

const scanSingleProject = async (req, res, next) => {
  try {
    const outcome = await runScanForProject(req.params.id);
    if (!outcome) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    const populated = await Project.findById(outcome.project._id).populate(
      'submittedBy',
      'fullName usn email department academicYear'
    );

    await logActivity({
      actor: req.user,
      action: 'PLAGIARISM_SCAN_RUN',
      entityType: 'plagiarism',
      entityId: populated._id,
      summary: `Re-scanned "${populated.title}" — similarity ${outcome.result.score}% (${outcome.result.riskLevel}).`,
    });

    emitToRole('admin', 'project:updated', populated);
    emitToRole('admin', 'dashboard:refresh', { reason: 'plagiarism_scan' });

    res.status(200).json({
      success: true,
      message: `Similarity scan completed: ${outcome.result.score}% (${outcome.result.riskLevel.toUpperCase()} risk).`,
      project: populated,
      similarity: outcome.result,
    });
  } catch (err) {
    next(err);
  }
};

const scanAllProjects = async (req, res, next) => {
  try {
    const settings = await Settings.getGlobal();
    const allProjects = await Project.find().select('_id title');
    let flaggedCount = 0;

    for (const p of allProjects) {
      const outcome = await runScanForProject(p._id);
      if (outcome) {
        const { flagged } = classifyRisk(outcome.result.score, settings);
        if (flagged) flaggedCount += 1;
      }
    }

    await logActivity({
      actor: req.user,
      action: 'PLAGIARISM_BATCH_SCAN',
      entityType: 'plagiarism',
      summary: `Executed full repository similarity scan across ${allProjects.length} projects (${flaggedCount} flagged).`,
    });

    emitToRole('admin', 'dashboard:refresh', { reason: 'plagiarism_batch_scan' });

    res.status(200).json({
      success: true,
      message: `Scanned ${allProjects.length} project(s). ${flaggedCount} project(s) flagged above threshold.`,
      scanned: allProjects.length,
      flaggedCount,
    });
  } catch (err) {
    next(err);
  }
};

const markAlertReviewed = async (req, res, next) => {
  try {
    const { reviewNote = 'Reviewed and cleared by administrator.' } = req.body;
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found.' });
    }

    project.similarity.reviewedByAdmin = true;
    project.similarity.reviewNote = reviewNote.trim();
    project.similarity.reviewedBy = req.user._id;
    project.similarity.reviewedAt = new Date();
    await project.save();

    const populated = await Project.findById(project._id)
      .populate('submittedBy', 'fullName usn email department academicYear')
      .populate('similarity.reviewedBy', 'fullName');

    await logActivity({
      actor: req.user,
      action: 'PLAGIARISM_ALERT_REVIEWED',
      entityType: 'plagiarism',
      entityId: project._id,
      summary: `Marked plagiarism alert for "${project.title}" as reviewed.`,
    });

    emitToRole('admin', 'dashboard:refresh', { reason: 'plagiarism_reviewed' });

    res.status(200).json({
      success: true,
      message: 'Plagiarism alert marked as reviewed.',
      project: populated,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPlagiarismAlerts,
  scanSingleProject,
  scanAllProjects,
  markAlertReviewed,
};
