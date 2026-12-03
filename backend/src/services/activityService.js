const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({ actor, action, entityType, entityId, summary, metadata = {} }) => {
  try {
    await ActivityLog.create({
      actor,
      action,
      entityType,
      entityId,
      summary,
      metadata,
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[ActivityLog error]', err.message);
    }
  }
};

module.exports = { logActivity };
