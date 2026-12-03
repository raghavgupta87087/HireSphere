const User = require('../models/User');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Report = require('../models/Report');
const ActivityLog = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../services/activityService');

const listUsers = asyncHandler(async (req, res) => {
  const { role, q, status } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status === 'active') {
    filter.isActive = true;
    filter.isSuspended = false;
  } else if (status === 'suspended') {
    filter.isSuspended = true;
  } else if (status === 'inactive') {
    filter.isActive = false;
  }
  if (q && q.trim()) {
    const regex = new RegExp(q.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
  res.json({ success: true, users });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive, isSuspended, suspensionReason = '' } = req.body;
  const user = await User.findById(req.params.id).select('-password');
  if (!user) throw new ApiError(404, 'User not found.');

  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(400, 'Admins cannot suspend or deactivate their own account.');
  }

  if (typeof isActive === 'boolean') user.isActive = isActive;
  if (typeof isSuspended === 'boolean') {
    user.isSuspended = isSuspended;
    user.suspensionReason = isSuspended ? suspensionReason : '';
  }

  await user.save();

  await logActivity({
    actor: req.user._id,
    action: 'admin_user_status_updated',
    entityType: 'User',
    entityId: user._id,
    summary: `Admin updated ${user.email}: active=${user.isActive}, suspended=${user.isSuspended}`,
  });

  res.json({
    success: true,
    message: 'User account status updated.',
    user,
  });
});

const listCompanies = asyncHandler(async (req, res) => {
  const { verificationStatus } = req.query;
  const filter = {};
  if (verificationStatus) filter.verificationStatus = verificationStatus;

  const companies = await Company.find(filter)
    .populate('owner', 'name email')
    .sort({ createdAt: -1 });
  res.json({ success: true, companies });
});

const verifyCompany = asyncHandler(async (req, res) => {
  const { verificationStatus, rejectionReason = '' } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(verificationStatus)) {
    throw new ApiError(400, 'Invalid verification status.');
  }

  const company = await Company.findById(req.params.id);
  if (!company) throw new ApiError(404, 'Company not found.');

  company.verificationStatus = verificationStatus;
  company.rejectionReason = verificationStatus === 'rejected' ? rejectionReason : '';
  company.verifiedBy = req.user._id;
  company.verifiedAt = new Date();
  await company.save();

  await createNotification({
    recipient: company.owner,
    type: 'company_verified',
    title: `Company ${verificationStatus === 'approved' ? 'Approved' : 'Verification Update'}`,
    message:
      verificationStatus === 'approved'
        ? `Your company "${company.name}" has been approved! Your jobs are now live on HireSphere.`
        : `Your company "${company.name}" verification status was set to ${verificationStatus}. ${rejectionReason}`.trim(),
    link: '/recruiter/company',
    metadata: { companyId: company._id, verificationStatus },
  });

  await logActivity({
    actor: req.user._id,
    action: 'company_verified',
    entityType: 'Company',
    entityId: company._id,
    summary: `Company "${company.name}" marked ${verificationStatus}`,
  });

  res.json({
    success: true,
    message: `Company ${verificationStatus}.`,
    company,
  });
});

const listAllJobs = asyncHandler(async (req, res) => {
  const { moderationStatus, status } = req.query;
  const filter = {};
  if (moderationStatus) filter.moderationStatus = moderationStatus;
  if (status) filter.status = status;

  const jobs = await Job.find(filter)
    .populate('company', 'name verificationStatus')
    .populate('postedBy', 'name email')
    .sort({ createdAt: -1 });

  res.json({ success: true, jobs });
});

const moderateJob = asyncHandler(async (req, res) => {
  const { moderationStatus, status, moderationReason = '' } = req.body;
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found.');

  if (moderationStatus) {
    if (!['approved', 'pending', 'rejected'].includes(moderationStatus)) {
      throw new ApiError(400, 'Invalid moderation status.');
    }
    job.moderationStatus = moderationStatus;
    if (moderationStatus === 'rejected') {
      job.status = 'removed';
    }
  }
  if (status) job.status = status;
  job.moderationReason = moderationReason;

  await job.save();

  await createNotification({
    recipient: job.postedBy,
    type: 'system',
    title: 'Job Moderation Update',
    message: `Your job "${job.title}" moderation status is "${job.moderationStatus}". ${moderationReason}`.trim(),
    link: '/recruiter/jobs',
  });

  await logActivity({
    actor: req.user._id,
    action: 'job_moderated',
    entityType: 'Job',
    entityId: job._id,
    summary: `Job "${job.title}" moderated: ${job.moderationStatus} (${job.status})`,
  });

  res.json({ success: true, message: 'Job moderation updated.', job });
});

const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId, reason, details = '' } = req.body;
  if (!targetType || !targetId || !reason) {
    throw new ApiError(400, 'targetType, targetId, and reason are required.');
  }

  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    targetId,
    reason,
    details,
  });

  res.status(201).json({
    success: true,
    message: 'Report submitted for admin review.',
    report,
  });
});

const listReports = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const reports = await Report.find(filter)
    .populate('reporter', 'name email role')
    .populate('resolvedBy', 'name')
    .sort({ createdAt: -1 });

  res.json({ success: true, reports });
});

const resolveReport = asyncHandler(async (req, res) => {
  const { status, adminNotes = '' } = req.body;
  if (!['reviewed', 'resolved', 'dismissed'].includes(status)) {
    throw new ApiError(400, 'Invalid report resolution status.');
  }

  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found.');

  report.status = status;
  report.adminNotes = adminNotes;
  report.resolvedBy = req.user._id;
  report.resolvedAt = new Date();
  await report.save();

  await logActivity({
    actor: req.user._id,
    action: 'report_resolved',
    entityType: 'Report',
    entityId: report._id,
    summary: `Report #${report._id} marked as ${status}`,
  });

  res.json({ success: true, message: `Report marked as ${status}.`, report });
});

const getActivityLogs = asyncHandler(async (req, res) => {
  const logs = await ActivityLog.find()
    .populate('actor', 'name email role')
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({ success: true, logs });
});

module.exports = {
  listUsers,
  updateUserStatus,
  listCompanies,
  verifyCompany,
  listAllJobs,
  moderateJob,
  createReport,
  listReports,
  resolveReport,
  getActivityLogs,
};
