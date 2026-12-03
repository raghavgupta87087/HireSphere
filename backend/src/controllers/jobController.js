const Job = require('../models/Job');
const Company = require('../models/Company');
const SavedJob = require('../models/SavedJob');
const Application = require('../models/Application');
const CandidateProfile = require('../models/CandidateProfile');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { isRecruiterOfCompany } = require('./companyController');
const { calculateJobMatch } = require('../services/matchingService');
const { logActivity } = require('../services/activityService');

const createJob = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    responsibilities,
    qualifications,
    jobType,
    workMode,
    location,
    experienceLevel,
    minExperienceYears,
    maxExperienceYears,
    salaryRange,
    requiredSkills,
    deadline,
    vacancyCount,
    status = 'open',
    companyId,
  } = req.body;

  if (!title || !description || !jobType || !location || !deadline) {
    throw new ApiError(
      400,
      'Title, description, jobType, location, and deadline are required.'
    );
  }

  let company;
  if (companyId) {
    company = await Company.findById(companyId);
  } else {
    company = await Company.findOne({
      $or: [{ owner: req.user._id }, { recruiters: req.user._id }],
    });
  }

  if (!company) {
    throw new ApiError(400, 'Please create a company profile before posting a job.');
  }

  if (!isRecruiterOfCompany(company, req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to post jobs for this company.');
  }

  const parsedDeadline = new Date(deadline);
  if (Number.isNaN(parsedDeadline.getTime())) {
    throw new ApiError(400, 'Invalid deadline date.');
  }

  const job = await Job.create({
    title,
    description,
    responsibilities: Array.isArray(responsibilities) ? responsibilities : [],
    qualifications: Array.isArray(qualifications) ? qualifications : [],
    jobType,
    workMode: workMode || 'onsite',
    location,
    experienceLevel: experienceLevel || 'mid',
    minExperienceYears: Number(minExperienceYears || 0),
    maxExperienceYears: Number(maxExperienceYears || 10),
    salaryRange: salaryRange || { min: 0, max: 0, currency: 'USD', period: 'yearly' },
    requiredSkills: Array.isArray(requiredSkills)
      ? requiredSkills
      : typeof requiredSkills === 'string'
        ? requiredSkills.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
    deadline: parsedDeadline,
    vacancyCount: Number(vacancyCount || 1),
    status,
    company: company._id,
    postedBy: req.user._id,
  });

  await logActivity({
    actor: req.user._id,
    action: 'job_created',
    entityType: 'Job',
    entityId: job._id,
    summary: `Job "${job.title}" created at ${company.name}`,
  });

  const populated = await Job.findById(job._id).populate(
    'company',
    'name logoUrl industry location verificationStatus'
  );

  res.status(201).json({
    success: true,
    message: 'Job posting created.',
    job: populated,
  });
});

const getJobs = asyncHandler(async (req, res) => {
  const {
    q,
    location,
    jobType,
    workMode,
    experienceLevel,
    companyId,
    minSalary,
    maxSalary,
    skill,
    sort = 'newest',
    page = 1,
    limit = 10,
  } = req.query;

  const approvedCompanies = await Company.find({
    isActive: true,
    verificationStatus: 'approved',
  }).select('_id name');

  const approvedIds = approvedCompanies.map((c) => c._id);

  const filter = {
    status: 'open',
    moderationStatus: 'approved',
    deadline: { $gte: new Date() },
    company: { $in: approvedIds },
  };

  if (companyId) {
    filter.company = companyId;
  }
  if (location) {
    filter.location = { $regex: location.trim(), $options: 'i' };
  }
  if (jobType) {
    filter.jobType = jobType;
  }
  if (workMode) {
    filter.workMode = workMode;
  }
  if (experienceLevel) {
    filter.experienceLevel = experienceLevel;
  }
  if (skill) {
    filter.requiredSkills = { $regex: skill.trim(), $options: 'i' };
  }
  if (minSalary) {
    filter['salaryRange.max'] = { $gte: Number(minSalary) };
  }
  if (maxSalary) {
    filter['salaryRange.min'] = { $lte: Number(maxSalary) };
  }
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matchingCompanyIds = approvedCompanies
      .filter((c) => regex.test(c.name))
      .map((c) => c._id);
    filter.$or = [
      { title: regex },
      { description: regex },
      { requiredSkills: regex },
      { location: regex },
      ...(matchingCompanyIds.length ? [{ company: { $in: matchingCompanyIds } }] : []),
    ];
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'salary_desc') sortOption = { 'salaryRange.max': -1, createdAt: -1 };
  if (sort === 'deadline') sortOption = { deadline: 1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('company', 'name logoUrl industry location verificationStatus')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Job.countDocuments(filter),
  ]);

  let enrichedJobs = jobs;

  if (req.user && req.user.role === 'candidate') {
    const jobIds = jobs.map((j) => j._id);
    const [profile, savedDocs, appliedDocs] = await Promise.all([
      CandidateProfile.findOne({ user: req.user._id }).select('skills').lean(),
      SavedJob.find({ candidate: req.user._id, job: { $in: jobIds } }).select('job').lean(),
      Application.find({ candidate: req.user._id, job: { $in: jobIds } }).select('job status').lean(),
    ]);

    const savedSet = new Set(savedDocs.map((s) => String(s.job)));
    const appliedMap = new Map(appliedDocs.map((a) => [String(a.job), a.status]));
    const candidateSkills = profile?.skills || [];

    enrichedJobs = jobs.map((job) => ({
      ...job,
      isSaved: savedSet.has(String(job._id)),
      applicationStatus: appliedMap.get(String(job._id)) || null,
      match: calculateJobMatch(candidateSkills, job.requiredSkills),
    }));
  }

  res.json({
    success: true,
    jobs: enrichedJobs,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

const getJobById = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id)
    .populate('company', 'name logoUrl industry location website description size verificationStatus')
    .lean();

  if (!job) {
    throw new ApiError(404, 'Job not found.');
  }

  let isSaved = false;
  let myApplication = null;
  let match = null;

  if (req.user && req.user.role === 'candidate') {
    const [saved, app, profile] = await Promise.all([
      SavedJob.findOne({ candidate: req.user._id, job: job._id }),
      Application.findOne({ candidate: req.user._id, job: job._id }).select('status createdAt'),
      CandidateProfile.findOne({ user: req.user._id }).select('skills').lean(),
    ]);
    isSaved = Boolean(saved);
    myApplication = app;
    match = calculateJobMatch(profile?.skills || [], job.requiredSkills);
  }

  res.json({
    success: true,
    job: {
      ...job,
      isSaved,
      myApplication,
      match,
    },
  });
});

const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate('company');
  if (!job) throw new ApiError(404, 'Job not found.');

  if (req.user.role !== 'admin' && !isRecruiterOfCompany(job.company, req.user._id)) {
    throw new ApiError(403, 'Not authorized to modify this job posting.');
  }

  const allowed = [
    'title',
    'description',
    'responsibilities',
    'qualifications',
    'jobType',
    'workMode',
    'location',
    'experienceLevel',
    'minExperienceYears',
    'maxExperienceYears',
    'salaryRange',
    'requiredSkills',
    'deadline',
    'vacancyCount',
    'status',
  ];

  allowed.forEach((field) => {
    if (req.body[field] !== undefined) {
      if (field === 'requiredSkills' && typeof req.body[field] === 'string') {
        job.requiredSkills = req.body[field]
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      } else {
        job[field] = req.body[field];
      }
    }
  });

  await job.save();
  const updated = await Job.findById(job._id).populate(
    'company',
    'name logoUrl industry location verificationStatus'
  );

  res.json({
    success: true,
    message: 'Job updated successfully.',
    job: updated,
  });
});

const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate('company');
  if (!job) throw new ApiError(404, 'Job not found.');

  if (req.user.role !== 'admin' && !isRecruiterOfCompany(job.company, req.user._id)) {
    throw new ApiError(403, 'Not authorized to delete this job posting.');
  }

  await Job.findByIdAndDelete(job._id);

  res.json({
    success: true,
    message: 'Job posting deleted.',
  });
});

const getRecruiterJobs = asyncHandler(async (req, res) => {
  const company = await Company.findOne({
    $or: [{ owner: req.user._id }, { recruiters: req.user._id }],
  });

  if (!company) {
    return res.json({ success: true, jobs: [], company: null });
  }

  const jobs = await Job.find({ company: company._id })
    .populate('company', 'name logoUrl verificationStatus')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, jobs, company });
});

const toggleSaveJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, 'Job not found.');

  const existing = await SavedJob.findOne({
    candidate: req.user._id,
    job: job._id,
  });

  if (existing) {
    await SavedJob.findByIdAndDelete(existing._id);
    return res.json({
      success: true,
      saved: false,
      message: 'Job removed from saved list.',
    });
  }

  await SavedJob.create({ candidate: req.user._id, job: job._id });
  res.status(201).json({
    success: true,
    saved: true,
    message: 'Job saved to your wishlist.',
  });
});

const getSavedJobs = asyncHandler(async (req, res) => {
  const saved = await SavedJob.find({ candidate: req.user._id })
    .populate({
      path: 'job',
      populate: { path: 'company', select: 'name logoUrl location industry' },
    })
    .sort({ createdAt: -1 });

  const items = saved.filter((s) => s.job).map((s) => ({
    savedAt: s.createdAt,
    ...s.job.toObject(),
    isSaved: true,
  }));

  res.json({ success: true, savedJobs: items });
});

module.exports = {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob,
  getRecruiterJobs,
  toggleSaveJob,
  getSavedJobs,
};
