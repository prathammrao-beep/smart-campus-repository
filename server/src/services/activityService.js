const ActivityLog = require('../models/ActivityLog');
const { emitToRole } = require('./socketService');

const logActivity = async ({
  actor,
  actorName,
  actorRole,
  action,
  entityType = 'project',
  entityId,
  summary,
  metadata,
}) => {
  try {
    const entry = await ActivityLog.create({
      actor: actor?._id || actor || undefined,
      actorName: actorName || actor?.fullName || 'System',
      actorRole: actorRole || actor?.role || 'system',
      action,
      entityType,
      entityId,
      summary,
      metadata,
    });
    emitToRole('admin', 'activity:new', entry);
    return entry;
  } catch (err) {
    console.warn('[ActivityLog] Failed to record activity:', err.message);
    return null;
  }
};

module.exports = { logActivity };
