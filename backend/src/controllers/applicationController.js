const Application = require('../models/Application');
const Job = require('../models/Job');
const Company = require('../models/Company');
const CandidateProfile = require('../models/CandidateProfile');
const Interview = require('../models/Interview');
const InterviewFeedback = require('../models/InterviewFeedback');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { isRecruiterOfCompany } = require('./companyController');
const { createNotification } = require('../services/notificationService');
const { calculateJobMatch } = require('../services/matchingService');
const { generateOfferLetterPdf } = require('../services/offerLetterService');
const { logActivity } = require('../services/activityService');

const applyToJob = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const { coverLetter = '' } = req.body;

  const job = await Job.findById(jobId).populate('company');
  if (!job) throw new ApiError(404, 'Job not found.');

  if (job.status !== 'open' || job.moderationStatus !== 'approved') {
    throw new ApiError(400, 'This job is no longer accepting applications.');
  }

  if (new Date(job.deadline) < new Date()) {
    throw new ApiError(400, 'The application deadline for this job has passed.');
  }

  const existing = await Application.findOne({
    job: job._id,
    candidate: req.user._id,
  });
  if (existing) {
    throw new ApiError(409, 'You have already applied for this job.');
  }

  let resumeUrl = '';
  let resumeName = '';

  if (req.file) {
    resumeUrl = `/uploads/resumes/${req.file.filename}`;
    resumeName = req.file.originalname;
  } else {
    const profile = await CandidateProfile.findOne({ user: req.user._id });
    if (profile?.resume?.url) {
      resumeUrl = profile.resume.url;
      resumeName = profile.resume.originalName || 'Saved Resume.pdf';
    }
  }

  if (!resumeUrl) {
    throw new ApiError(
      400,
      'Please upload a PDF resume or save one in your profile before applying.'
    );
  }

  const application = await Application.create({
    job: job._id,
    candidate: req.user._id,
    company: job.company._id,
    resumeUrl,
    resumeName,
    coverLetter,
    status: 'Applied',
    statusHistory: [
      {
        status: 'Applied',
        changedBy: req.user._id,
        note: 'Application submitted by candidate',
      },
    ],
  });

  await Job.findByIdAndUpdate(job._id, { $inc: { applicantCount: 1 } });

  await createNotification({
    recipient: job.postedBy,
    type: 'application_submitted',
    title: 'New Application Received',
    message: `${req.user.name} applied for ${job.title}.`,
    link: `/recruiter/jobs/${job._id}/applicants`,
    metadata: { applicationId: application._id, jobId: job._id },
  });

  await createNotification({
    recipient: req.user._id,
    type: 'application_submitted',
    title: 'Application Confirmed',
    message: `Your application for ${job.title} at ${job.company.name} has been submitted.`,
    link: '/candidate/applications',
    metadata: { applicationId: application._id, jobId: job._id },
  });

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully.',
    application,
  });
});

const getMyApplications = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { candidate: req.user._id };
  if (status) filter.status = status;

  const applications = await Application.find(filter)
    .populate('job', 'title location jobType salaryRange status deadline')
    .populate('company', 'name logoUrl location industry')
    .sort({ createdAt: -1 })
    .lean();

  const appIds = applications.map((a) => a._id);
  const [interviews, feedbacks] = await Promise.all([
    Interview.find({ application: { $in: appIds } }).sort({ scheduledAt: 1 }).lean(),
    InterviewFeedback.find({ application: { $in: appIds }, isFinalDecision: true })
      .select('application recommendation totalScore remarks createdAt')
      .lean(),
  ]);

  const interviewMap = new Map();
  interviews.forEach((iv) => {
    const key = String(iv.application);
    if (!interviewMap.has(key)) interviewMap.set(key, []);
    interviewMap.get(key).push(iv);
  });

  const feedbackMap = new Map();
  feedbacks.forEach((fb) => {
    feedbackMap.set(String(fb.application), fb);
  });

  const enriched = applications.map((app) => ({
    ...app,
    recruiterNotes: undefined, // Never expose internal notes to candidates
    interviews: interviewMap.get(String(app._id)) || [],
    finalFeedback: feedbackMap.get(String(app._id)) || null,
  }));

  res.json({ success: true, applications: enriched });
});

const enrichApplicants = async (applications, jobRequiredSkills = []) => {
  const candidateIds = applications.map((a) => a.candidate._id || a.candidate);
  const profiles = await CandidateProfile.find({ user: { $in: candidateIds } }).lean();
  const profileMap = new Map(profiles.map((p) => [String(p.user), p]));

  return applications.map((app) => {
    const candId = String(app.candidate._id || app.candidate);
    const profile = profileMap.get(candId) || null;
    const skills = profile?.skills || [];
    const reqSkills = app.job?.requiredSkills || jobRequiredSkills;
    return {
      ...app,
      candidateProfile: profile,
      match: calculateJobMatch(skills, reqSkills),
    };
  });
};

const getJobApplications = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId).populate('company');
  if (!job) throw new ApiError(404, 'Job not found.');

  if (req.user.role !== 'admin' && !isRecruiterOfCompany(job.company, req.user._id)) {
    throw new ApiError(403, 'Not authorized to view applicants for this job.');
  }

  const { status, skill, minExperience, q } = req.query;
  const filter = { job: job._id };
  if (status) filter.status = status;

  const applications = await Application.find(filter)
    .populate('candidate', 'name email avatarUrl')
    .populate('job', 'title requiredSkills location')
    .sort({ createdAt: -1 })
    .lean();

  let enriched = await enrichApplicants(applications, job.requiredSkills);

  if (skill) {
    const skillLower = skill.toLowerCase().trim();
    enriched = enriched.filter((a) =>
      (a.candidateProfile?.skills || []).some((s) => s.toLowerCase().includes(skillLower))
    );
  }
  if (minExperience) {
    const minExp = Number(minExperience);
    enriched = enriched.filter(
      (a) => (a.candidateProfile?.totalExperienceYears || 0) >= minExp
    );
  }
  if (q && q.trim()) {
    const qLower = q.toLowerCase().trim();
    enriched = enriched.filter(
      (a) =>
        a.candidate?.name?.toLowerCase().includes(qLower) ||
        a.candidate?.email?.toLowerCase().includes(qLower) ||
        (a.candidateProfile?.headline || '').toLowerCase().includes(qLower)
    );
  }

  res.json({ success: true, job, applications: enriched });
});

const getCompanyApplications = asyncHandler(async (req, res) => {
  const company = await Company.findOne({
    $or: [{ owner: req.user._id }, { recruiters: req.user._id }],
  });
  if (!company) return res.json({ success: true, applications: [] });

  const { status, jobId, skill, minExperience, q } = req.query;
  const filter = { company: company._id };
  if (status) filter.status = status;
  if (jobId) filter.job = jobId;

  const applications = await Application.find(filter)
    .populate('candidate', 'name email avatarUrl')
    .populate('job', 'title requiredSkills location')
    .sort({ createdAt: -1 })
    .lean();

  let enriched = await enrichApplicants(applications);

  if (skill) {
    const skillLower = skill.toLowerCase().trim();
    enriched = enriched.filter((a) =>
      (a.candidateProfile?.skills || []).some((s) => s.toLowerCase().includes(skillLower))
    );
  }
  if (minExperience) {
    const minExp = Number(minExperience);
    enriched = enriched.filter(
      (a) => (a.candidateProfile?.totalExperienceYears || 0) >= minExp
    );
  }
  if (q && q.trim()) {
    const qLower = q.toLowerCase().trim();
    enriched = enriched.filter(
      (a) =>
        a.candidate?.name?.toLowerCase().includes(qLower) ||
        a.job?.title?.toLowerCase().includes(qLower)
    );
  }

  res.json({ success: true, applications: enriched });
});

const getApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id)
    .populate('candidate', 'name email avatarUrl')
    .populate('job')
    .populate('company')
    .populate('recruiterNotes.author', 'name role')
    .populate('statusHistory.changedBy', 'name role')
    .lean();

  if (!application) throw new ApiError(404, 'Application not found.');

  const isOwnerCandidate = String(application.candidate._id) === String(req.user._id);
  const isCompanyRecruiter =
    req.user.role === 'recruiter' && isRecruiterOfCompany(application.company, req.user._id);

  if (req.user.role !== 'admin' && !isOwnerCandidate && !isCompanyRecruiter) {
    throw new ApiError(403, 'Not authorized to view this application.');
  }

  const [candidateProfile, interviews, feedbacks] = await Promise.all([
    CandidateProfile.findOne({ user: application.candidate._id }).lean(),
    Interview.find({ application: application._id }).sort({ roundNumber: 1, scheduledAt: 1 }).lean(),
    InterviewFeedback.find({ application: application._id })
      .populate('reviewer', 'name role')
      .sort({ createdAt: 1 })
      .lean(),
  ]);

  if (isOwnerCandidate && req.user.role === 'candidate') {
    application.recruiterNotes = undefined;
  }

  res.json({
    success: true,
    application,
    candidateProfile,
    interviews,
    feedbacks,
    match: calculateJobMatch(candidateProfile?.skills || [], application.job?.requiredSkills || []),
  });
});

const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  if (!Application.APPLICATION_STATUSES.includes(status)) {
    throw new ApiError(400, 'Invalid application status.');
  }

  const application = await Application.findById(req.params.id)
    .populate('company')
    .populate('job', 'title')
    .populate('candidate', 'name email');

  if (!application) throw new ApiError(404, 'Application not found.');

  if (req.user.role !== 'admin' && !isRecruiterOfCompany(application.company, req.user._id)) {
    throw new ApiError(403, 'Not authorized to update this application status.');
  }

  application.status = status;
  application.statusHistory.push({
    status,
    changedBy: req.user._id,
    note,
    changedAt: new Date(),
  });

  await application.save();

  await createNotification({
    recipient: application.candidate._id,
    type: 'status_changed',
    title: `Application Status: ${status}`,
    message: `Your application for ${application.job.title} at ${application.company.name} is now "${status}".`,
    link: '/candidate/applications',
    metadata: { applicationId: application._id, status },
    emailTo: application.candidate.email,
  });

  await logActivity({
    actor: req.user._id,
    action: 'application_status_updated',
    entityType: 'Application',
    entityId: application._id,
    summary: `Moved ${application.candidate.name}'s application for ${application.job.title} to ${status}`,
  });

  res.json({
    success: true,
    message: `Application status updated to ${status}.`,
    application,
  });
});

const addRecruiterNote = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) {
    throw new ApiError(400, 'Note text is required.');
  }

  const application = await Application.findById(req.params.id).populate('company');
  if (!application) throw new ApiError(404, 'Application not found.');

  if (req.user.role !== 'admin' && !isRecruiterOfCompany(application.company, req.user._id)) {
    throw new ApiError(403, 'Not authorized to add notes to this application.');
  }

  application.recruiterNotes.push({
    author: req.user._id,
    text: text.trim(),
    createdAt: new Date(),
  });
  await application.save();

  const updated = await Application.findById(application._id).populate(
    'recruiterNotes.author',
    'name role'
  );

  res.status(201).json({
    success: true,
    message: 'Recruiter note added.',
    recruiterNotes: updated.recruiterNotes,
  });
});

const generateAndDownloadOfferLetter = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id)
    .populate('candidate', 'name email')
    .populate('job', 'title jobType salaryRange')
    .populate('company');

  if (!application) throw new ApiError(404, 'Application not found.');

  const isCandidateOwner = String(application.candidate._id) === String(req.user._id);
  const isRecruiter =
    req.user.role === 'recruiter' && isRecruiterOfCompany(application.company, req.user._id);

  if (req.user.role !== 'admin' && !isCandidateOwner && !isRecruiter) {
    throw new ApiError(403, 'Not authorized to access this offer letter.');
  }

  if (application.status !== 'Selected') {
    throw new ApiError(
      400,
      'Offer letters can only be generated for candidates with "Selected" status.'
    );
  }

  if (isRecruiter && (req.body?.salary || req.body?.startDate || req.body?.notes)) {
    application.offerDetails = {
      salary: req.body.salary || application.offerDetails?.salary || '',
      startDate: req.body.startDate || application.offerDetails?.startDate || '',
      notes: req.body.notes || application.offerDetails?.notes || '',
      generatedAt: new Date(),
    };
    await application.save();
  }

  const defaultSalary =
    application.job?.salaryRange?.max > 0
      ? `${application.job.salaryRange.currency || 'USD'} ${application.job.salaryRange.min} - ${application.job.salaryRange.max} / ${application.job.salaryRange.period || 'yearly'}`
      : 'Competitive Package';

  const pdfBuffer = await generateOfferLetterPdf({
    candidateName: application.candidate.name,
    candidateEmail: application.candidate.email,
    companyName: application.company.name,
    companyLocation: application.company.location,
    jobTitle: application.job.title,
    jobType: application.job.jobType,
    salary: req.body?.salary || application.offerDetails?.salary || defaultSalary,
    startDate: req.body?.startDate || application.offerDetails?.startDate || '',
    recruiterName: req.user.name,
    notes: req.body?.notes || application.offerDetails?.notes || '',
  });

  const safeName = application.candidate.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="Offer_Letter_${safeName}.pdf"`
  );
  res.send(pdfBuffer);
});

module.exports = {
  applyToJob,
  getMyApplications,
  getJobApplications,
  getCompanyApplications,
  getApplicationById,
  updateApplicationStatus,
  addRecruiterNote,
  generateAndDownloadOfferLetter,
};
