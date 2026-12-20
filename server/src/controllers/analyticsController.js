const User = require('../models/User');
const Project = require('../models/Project');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');

const getAdminDashboard = async (_req, res, next) => {
  try {
    const [
      totalStudents,
      activeStudents,
      totalProjects,
      pendingReviews,
      approvedProjects,
      rejectedProjects,
      revisionRequired,
      archivedProjects,
      plagiarismAlerts,
      recentSubmissions,
      recentStudents,
      recentActivities,
      departmentStats,
      yearStats,
      statusStats,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'student', isActive: true }),
      Project.countDocuments(),
      Project.countDocuments({ status: { $in: ['pending', 'under_review'] } }),
      Project.countDocuments({ status: 'approved' }),
      Project.countDocuments({ status: 'rejected' }),
      Project.countDocuments({ status: 'revision_required' }),
      Project.countDocuments({ isArchived: true }),
      Project.countDocuments({ 'similarity.flagged': true }),
      Project.find()
        .populate('submittedBy', 'fullName usn department')
        .sort({ createdAt: -1 })
        .limit(6)
        .select('title department academicYear status similarity.score similarity.riskLevel createdAt submittedBy'),
      User.find({ role: 'student' })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('fullName usn email department academicYear isActive createdAt'),
      ActivityLog.find().sort({ createdAt: -1 }).limit(10),
      Project.aggregate([
        {
          $group: {
            _id: '$department',
            total: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            pending: {
              $sum: { $cond: [{ $in: ['$status', ['pending', 'under_review']] }, 1, 0] },
            },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Project.aggregate([
        {
          $group: {
            _id: '$academicYear',
            total: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            archived: { $sum: { $cond: ['$isArchived', 1, 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Project.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const approvalActivity = await ActivityLog.find({
      action: { $in: ['PROJECT_APPROVED', 'PROJECT_REJECTED', 'PROJECT_REVISION_REQUIRED'] },
    })
      .sort({ createdAt: -1 })
      .limit(6);

    res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        activeStudents,
        totalProjects,
        pendingReviews,
        approvedProjects,
        rejectedProjects,
        revisionRequired,
        archivedProjects,
        plagiarismAlerts,
      },
      charts: {
        departmentStats: departmentStats.map((d) => ({
          department: d._id,
          shortName: d._id
            .replace(' & ', ' ')
            .split(' ')
            .map((w) => w[0])
            .join('')
            .slice(0, 4)
            .toUpperCase(),
          total: d.total,
          approved: d.approved,
          pending: d.pending,
        })),
        yearStats: yearStats.map((y) => ({
          year: y._id,
          total: y.total,
          approved: y.approved,
          archived: y.archived,
        })),
        statusStats: statusStats.map((s) => ({
          status: s._id,
          count: s.count,
        })),
      },
      recentSubmissions,
      recentStudents,
      approvalActivity,
      recentActivities,
    });
  } catch (err) {
    next(err);
  }
};

const getStudentDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [
      totalSubmitted,
      approvedProjects,
      pendingProjects,
      rejectedProjects,
      revisionRequired,
      recentSubmissions,
      latestNotifications,
      repositoryCount,
    ] = await Promise.all([
      Project.countDocuments({ submittedBy: userId }),
      Project.countDocuments({ submittedBy: userId, status: 'approved' }),
      Project.countDocuments({
        submittedBy: userId,
        status: { $in: ['pending', 'under_review'] },
      }),
      Project.countDocuments({ submittedBy: userId, status: 'rejected' }),
      Project.countDocuments({ submittedBy: userId, status: 'revision_required' }),
      Project.find({ submittedBy: userId })
        .sort({ updatedAt: -1 })
        .limit(6)
        .select(
          'title department academicYear status similarity.score similarity.riskLevel review createdAt updatedAt isArchived'
        ),
      Notification.find({ recipient: userId }).sort({ createdAt: -1 }).limit(6),
      Project.countDocuments({ status: 'approved', isArchived: false }),
    ]);

    const feedbackItems = await Project.find({
      submittedBy: userId,
      'review.feedback': { $exists: true, $ne: '' },
    })
      .sort({ 'review.reviewedAt': -1 })
      .limit(4)
      .select('title status review');

    res.status(200).json({
      success: true,
      stats: {
        totalSubmitted,
        approvedProjects,
        pendingProjects,
        rejectedProjects,
        revisionRequired,
        repositoryCount,
      },
      recentSubmissions,
      feedbackItems,
      latestNotifications,
    });
  } catch (err) {
    next(err);
  }
};

const getReports = async (_req, res, next) => {
  try {
    const [
      byDepartment,
      byYear,
      byCategory,
      byRisk,
      monthlySubmissions,
      totalsAgg,
      totalStudents,
    ] = await Promise.all([
      Project.aggregate([
        {
          $group: {
            _id: '$department',
            total: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
            pending: {
              $sum: { $cond: [{ $in: ['$status', ['pending', 'under_review']] }, 1, 0] },
            },
            archived: { $sum: { $cond: ['$isArchived', 1, 0] } },
            avgSimilarity: { $avg: '$similarity.score' },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Project.aggregate([
        {
          $group: {
            _id: '$academicYear',
            total: { $sum: 1 },
            approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
            archived: { $sum: { $cond: ['$isArchived', 1, 0] } },
            avgSimilarity: { $avg: '$similarity.score' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Project.aggregate([
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      Project.aggregate([
        {
          $group: {
            _id: '$similarity.riskLevel',
            count: { $sum: 1 },
          },
        },
      ]),
      Project.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 },
      ]),
      Project.aggregate([
        {
          $group: {
            _id: null,
            totalProjects: { $sum: 1 },
            totalViews: { $sum: '$viewsCount' },
            totalDownloads: { $sum: '$downloadsCount' },
            avgSimilarity: { $avg: '$similarity.score' },
          },
        },
      ]),
      User.countDocuments({ role: 'student' }),
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    res.status(200).json({
      success: true,
      summary: {
        totalProjects: totalsAgg[0]?.totalProjects || 0,
        totalStudents,
        totalViews: totalsAgg[0]?.totalViews || 0,
        totalDownloads: totalsAgg[0]?.totalDownloads || 0,
        avgSimilarity: Math.round((totalsAgg[0]?.avgSimilarity || 0) * 10) / 10,
      },
      byDepartment: byDepartment.map((d) => ({
        department: d._id,
        total: d.total,
        approved: d.approved,
        rejected: d.rejected,
        pending: d.pending,
        archived: d.archived,
        avgSimilarity: Math.round((d.avgSimilarity || 0) * 10) / 10,
      })),
      byYear: byYear.map((y) => ({
        year: y._id,
        total: y.total,
        approved: y.approved,
        archived: y.archived,
        avgSimilarity: Math.round((y.avgSimilarity || 0) * 10) / 10,
      })),
      byCategory: byCategory.map((c) => ({ category: c._id, count: c.count })),
      byRisk: byRisk.map((r) => ({ riskLevel: r._id || 'low', count: r.count })),
      monthlySubmissions: monthlySubmissions.map((m) => ({
        period: `${monthNames[m._id.month - 1]} ${String(m._id.year).slice(-2)}`,
        count: m.count,
      })),
    });
  } catch (err) {
    next(err);
  }
};

const escapeCsv = (val) => {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const exportReportCsv = async (req, res, next) => {
  try {
    const type = req.query.type || 'projects';

    if (type === 'students') {
      const students = await User.find({ role: 'student' }).sort({ createdAt: -1 }).lean();
      const header = ['Full Name', 'USN', 'Email', 'Department', 'Course', 'Semester', 'Academic Year', 'Phone', 'Active'];
      const rows = students.map((s) =>
        [
          s.fullName,
          s.usn,
          s.email,
          s.department,
          s.course,
          s.semester,
          s.academicYear,
          s.phone,
          s.isActive ? 'Yes' : 'No',
        ]
          .map(escapeCsv)
          .join(',')
      );
      const csv = [header.join(','), ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="students_report.csv"');
      return res.send(csv);
    }

    const filter = type === 'plagiarism' ? { 'similarity.flagged': true } : {};
    const projects = await Project.find(filter)
      .populate('submittedBy', 'fullName usn email')
      .sort({ createdAt: -1 })
      .lean();

    const header = [
      'Title',
      'Student Name',
      'USN',
      'Department',
      'Academic Year',
      'Category',
      'Status',
      'Similarity %',
      'Risk Level',
      'Archived',
      'Views',
      'Downloads',
      'Submitted At',
    ];
    const rows = projects.map((p) =>
      [
        p.title,
        p.submittedBy?.fullName || '',
        p.submittedBy?.usn || '',
        p.department,
        p.academicYear,
        p.category,
        p.status,
        p.similarity?.score ?? 0,
        p.similarity?.riskLevel || 'low',
        p.isArchived ? 'Yes' : 'No',
        p.viewsCount || 0,
        p.downloadsCount || 0,
        p.submittedAt ? new Date(p.submittedAt).toISOString().split('T')[0] : '',
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csv = [header.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${type}_report.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAdminDashboard,
  getStudentDashboard,
  getReports,
  exportReportCsv,
};
