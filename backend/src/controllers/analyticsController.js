const mongoose = require('mongoose');
const Company = require('../models/Company');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Interview = require('../models/Interview');
const User = require('../models/User');
const Report = require('../models/Report');
const asyncHandler = require('../utils/asyncHandler');

const getRecruiterAnalytics = asyncHandler(async (req, res) => {
  const company = await Company.findOne({
    $or: [{ owner: req.user._id }, { recruiters: req.user._id }],
  });

  if (!company) {
    return res.json({
      success: true,
      hasCompany: false,
      summary: {
        activeJobs: 0,
        totalJobs: 0,
        totalApplications: 0,
        shortlistedCount: 0,
        selectedCount: 0,
        selectionRate: 0,
        upcomingInterviews: 0,
      },
      applicationsByStatus: [],
      applicationsPerJob: [],
    });
  }

  const companyObjId = new mongoose.Types.ObjectId(company._id);

  const [jobStats, statusAgg, perJobAgg, upcomingInterviews] = await Promise.all([
    Job.aggregate([
      { $match: { company: companyObjId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { company: companyObjId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { company: companyObjId } },
      {
        $group: {
          _id: '$job',
          total: { $sum: 1 },
          shortlisted: {
            $sum: { $cond: [{ $eq: ['$status', 'Shortlisted'] }, 1, 0] },
          },
          selected: {
            $sum: { $cond: [{ $eq: ['$status', 'Selected'] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'jobs',
          localField: '_id',
          foreignField: '_id',
          as: 'jobInfo',
        },
      },
      { $unwind: '$jobInfo' },
      {
        $project: {
          jobId: '$_id',
          title: '$jobInfo.title',
          status: '$jobInfo.status',
          total: 1,
          shortlisted: 1,
          selected: 1,
        },
      },
      { $sort: { total: -1 } },
      { $limit: 10 },
    ]),
    Interview.countDocuments({
      company: companyObjId,
      status: { $in: ['scheduled', 'rescheduled'] },
      scheduledAt: { $gte: new Date() },
    }),
  ]);

  const statusMap = new Map(statusAgg.map((s) => [s._id, s.count]));
  const totalApplications = statusAgg.reduce((acc, s) => acc + s.count, 0);
  const selectedCount = statusMap.get('Selected') || 0;
  const shortlistedCount = statusMap.get('Shortlisted') || 0;

  const activeJobs = jobStats.find((j) => j._id === 'open')?.count || 0;
  const totalJobs = jobStats.reduce((acc, j) => acc + j.count, 0);

  const orderedStatuses = Application.APPLICATION_STATUSES.map((st) => ({
    status: st,
    count: statusMap.get(st) || 0,
  }));

  res.json({
    success: true,
    hasCompany: true,
    company,
    summary: {
      activeJobs,
      totalJobs,
      totalApplications,
      shortlistedCount,
      selectedCount,
      selectionRate:
        totalApplications > 0 ? Math.round((selectedCount / totalApplications) * 100) : 0,
      upcomingInterviews,
    },
    applicationsByStatus: orderedStatuses,
    applicationsPerJob: perJobAgg,
  });
});

const getAdminAnalytics = asyncHandler(async (req, res) => {
  const [usersByRole, companiesByStatus, jobsByStatus, appsByStatus, openReports] =
    await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Company.aggregate([{ $group: { _id: '$verificationStatus', count: { $sum: 1 } } }]),
      Job.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Report.countDocuments({ status: 'open' }),
    ]);

  const toObj = (arr) => arr.reduce((acc, item) => ({ ...acc, [item._id]: item.count }), {});

  const userCounts = toObj(usersByRole);
  const companyCounts = toObj(companiesByStatus);
  const jobCounts = toObj(jobsByStatus);
  const appCounts = toObj(appsByStatus);

  const totalUsers = Object.values(userCounts).reduce((a, b) => a + b, 0);
  const totalCompanies = Object.values(companyCounts).reduce((a, b) => a + b, 0);
  const totalJobs = Object.values(jobCounts).reduce((a, b) => a + b, 0);
  const totalApplications = Object.values(appCounts).reduce((a, b) => a + b, 0);
  const selected = appCounts.Selected || 0;

  res.json({
    success: true,
    summary: {
      totalUsers,
      candidates: userCounts.candidate || 0,
      recruiters: userCounts.recruiter || 0,
      admins: userCounts.admin || 0,
      totalCompanies,
      pendingCompanies: companyCounts.pending || 0,
      approvedCompanies: companyCounts.approved || 0,
      totalJobs,
      openJobs: jobCounts.open || 0,
      totalApplications,
      selectedCount: selected,
      selectionRate: totalApplications > 0 ? Math.round((selected / totalApplications) * 100) : 0,
      openReports,
    },
    applicationsByStatus: Application.APPLICATION_STATUSES.map((st) => ({
      status: st,
      count: appCounts[st] || 0,
    })),
  });
});

module.exports = { getRecruiterAnalytics, getAdminAnalytics };
