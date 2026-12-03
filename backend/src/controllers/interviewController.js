const Interview = require('../models/Interview');
const InterviewFeedback = require('../models/InterviewFeedback');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { isRecruiterOfCompany } = require('./companyController');
const { createNotification } = require('../services/notificationService');
const { generateInterviewIcs } = require('../services/calendarService');

const scheduleInterview = asyncHandler(async (req, res) => {
  const {
    applicationId,
    roundTitle = 'Technical Round 1',
    roundNumber,
    scheduledAt,
    durationMinutes = 45,
    interviewType = 'video',
    meetingLinkOrLocation,
    interviewers = [],
    notes = '',
  } = req.body;

  if (!applicationId || !scheduledAt || !meetingLinkOrLocation) {
    throw new ApiError(
      400,
      'applicationId, scheduledAt, and meetingLinkOrLocation are required.'
    );
  }

  const parsedDate = new Date(scheduledAt);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new ApiError(400, 'Invalid interview date/time.');
  }

  const application = await Application.findById(applicationId)
    .populate('company')
    .populate('job', 'title')
    .populate('candidate', 'name email');

  if (!application) throw new ApiError(404, 'Application not found.');

  if (req.user.role !== 'admin' && !isRecruiterOfCompany(application.company, req.user._id)) {
    throw new ApiError(403, 'Not authorized to schedule interviews for this application.');
  }

  const existingCount = await Interview.countDocuments({ application: application._id });

  const interview = await Interview.create({
    application: application._id,
    job: application.job._id,
    candidate: application.candidate._id,
    recruiter: req.user._id,
    company: application.company._id,
    roundNumber: roundNumber || existingCount + 1,
    roundTitle,
    scheduledAt: parsedDate,
    durationMinutes: Number(durationMinutes),
    interviewType,
    meetingLinkOrLocation,
    interviewers,
    notes,
    status: 'scheduled',
  });

  if (application.status !== 'Interview Scheduled') {
    application.status = 'Interview Scheduled';
    application.statusHistory.push({
      status: 'Interview Scheduled',
      changedBy: req.user._id,
      note: `Scheduled ${roundTitle} on ${parsedDate.toLocaleString()}`,
    });
    await application.save();
  }

  await createNotification({
    recipient: application.candidate._id,
    type: 'interview_scheduled',
    title: 'Interview Scheduled',
    message: `${roundTitle} for ${application.job.title} at ${application.company.name} is scheduled for ${parsedDate.toLocaleString()}.`,
    link: '/candidate/interviews',
    metadata: { interviewId: interview._id, applicationId: application._id },
    emailTo: application.candidate.email,
  });

  res.status(201).json({
    success: true,
    message: 'Interview scheduled successfully.',
    interview,
  });
});

const updateInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id)
    .populate('company')
    .populate('job', 'title')
    .populate('candidate', 'name email');

  if (!interview) throw new ApiError(404, 'Interview not found.');

  if (req.user.role !== 'admin' && !isRecruiterOfCompany(interview.company, req.user._id)) {
    throw new ApiError(403, 'Not authorized to update this interview.');
  }

  const {
    scheduledAt,
    durationMinutes,
    interviewType,
    meetingLinkOrLocation,
    roundTitle,
    interviewers,
    notes,
    status,
  } = req.body;

  let wasRescheduled = false;
  if (scheduledAt) {
    const parsedDate = new Date(scheduledAt);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new ApiError(400, 'Invalid interview date/time.');
    }
    if (parsedDate.getTime() !== new Date(interview.scheduledAt).getTime()) {
      wasRescheduled = true;
    }
    interview.scheduledAt = parsedDate;
  }

  if (durationMinutes !== undefined) interview.durationMinutes = Number(durationMinutes);
  if (interviewType) interview.interviewType = interviewType;
  if (meetingLinkOrLocation) interview.meetingLinkOrLocation = meetingLinkOrLocation;
  if (roundTitle) interview.roundTitle = roundTitle;
  if (interviewers) interview.interviewers = interviewers;
  if (notes !== undefined) interview.notes = notes;
  if (status) {
    interview.status = status;
  } else if (wasRescheduled) {
    interview.status = 'rescheduled';
  }

  await interview.save();

  await createNotification({
    recipient: interview.candidate._id,
    type: 'interview_updated',
    title: wasRescheduled ? 'Interview Rescheduled' : 'Interview Updated',
    message: `${interview.roundTitle} for ${interview.job.title} has been updated. New time: ${new Date(interview.scheduledAt).toLocaleString()}.`,
    link: '/candidate/interviews',
    metadata: { interviewId: interview._id },
  });

  res.json({
    success: true,
    message: 'Interview updated successfully.',
    interview,
  });
});

const cancelInterview = asyncHandler(async (req, res) => {
  const { reason = '' } = req.body;
  const interview = await Interview.findById(req.params.id)
    .populate('company')
    .populate('job', 'title')
    .populate('candidate', 'name email');

  if (!interview) throw new ApiError(404, 'Interview not found.');

  if (req.user.role !== 'admin' && !isRecruiterOfCompany(interview.company, req.user._id)) {
    throw new ApiError(403, 'Not authorized to cancel this interview.');
  }

  interview.status = 'cancelled';
  interview.cancellationReason = reason;
  await interview.save();

  await createNotification({
    recipient: interview.candidate._id,
    type: 'interview_cancelled',
    title: 'Interview Cancelled',
    message: `${interview.roundTitle} for ${interview.job.title} was cancelled.${reason ? ` Reason: ${reason}` : ''}`,
    link: '/candidate/interviews',
    metadata: { interviewId: interview._id },
  });

  res.json({
    success: true,
    message: 'Interview cancelled.',
    interview,
  });
});

const getMyInterviews = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'candidate'
      ? { candidate: req.user._id }
      : { recruiter: req.user._id };

  const interviews = await Interview.find(filter)
    .populate('job', 'title location')
    .populate('company', 'name logoUrl')
    .populate('candidate', 'name email avatarUrl')
    .populate('recruiter', 'name email')
    .sort({ scheduledAt: 1 })
    .lean();

  const ivIds = interviews.map((i) => i._id);
  const feedbacks = await InterviewFeedback.find({ interview: { $in: ivIds } }).lean();
  const fbMap = new Map();
  feedbacks.forEach((f) => {
    const key = String(f.interview);
    if (!fbMap.has(key)) fbMap.set(key, []);
    fbMap.get(key).push(f);
  });

  const enriched = interviews.map((iv) => ({
    ...iv,
    feedbacks: fbMap.get(String(iv._id)) || [],
  }));

  res.json({ success: true, interviews: enriched });
});

const downloadInterviewIcs = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id)
    .populate('job', 'title')
    .populate('company', 'name');

  if (!interview) throw new ApiError(404, 'Interview not found.');

  const isParticipant =
    String(interview.candidate) === String(req.user._id) ||
    String(interview.recruiter) === String(req.user._id) ||
    req.user.role === 'admin';

  if (!isParticipant) {
    throw new ApiError(403, 'Not authorized to export this interview calendar event.');
  }

  const icsContent = generateInterviewIcs({
    interviewId: interview._id,
    jobTitle: interview.job.title,
    companyName: interview.company.name,
    roundTitle: interview.roundTitle,
    scheduledAt: interview.scheduledAt,
    durationMinutes: interview.durationMinutes,
    meetingLinkOrLocation: interview.meetingLinkOrLocation,
    notes: interview.notes,
  });

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="interview-round-${interview.roundNumber}.ics"`
  );
  res.send(icsContent);
});

const addInterviewFeedback = asyncHandler(async (req, res) => {
  const {
    interviewerName,
    scores,
    recommendation,
    remarks,
    isFinalDecision = false,
    finalStatus,
  } = req.body;

  const interview = await Interview.findById(req.params.id)
    .populate('company')
    .populate('job', 'title');
  if (!interview) throw new ApiError(404, 'Interview not found.');

  if (req.user.role !== 'admin' && !isRecruiterOfCompany(interview.company, req.user._id)) {
    throw new ApiError(403, 'Not authorized to evaluate this interview.');
  }

  if (!scores || !recommendation || !remarks) {
    throw new ApiError(400, 'Scorecard scores, recommendation, and remarks are required.');
  }

  const feedback = await InterviewFeedback.create({
    interview: interview._id,
    application: interview.application,
    reviewer: req.user._id,
    interviewerName: interviewerName || req.user.name,
    scores,
    recommendation,
    remarks,
    isFinalDecision: Boolean(isFinalDecision),
  });

  if (interview.status === 'scheduled' || interview.status === 'rescheduled') {
    interview.status = 'completed';
    await interview.save();
  }

  if (isFinalDecision && ['Selected', 'Rejected'].includes(finalStatus)) {
    const application = await Application.findById(interview.application);
    if (application) {
      application.status = finalStatus;
      application.statusHistory.push({
        status: finalStatus,
        changedBy: req.user._id,
        note: `Final decision recorded after ${interview.roundTitle}: ${remarks}`,
      });
      await application.save();

      await createNotification({
        recipient: interview.candidate,
        type: 'status_changed',
        title: `Hiring Decision: ${finalStatus}`,
        message: `Your application for ${interview.job.title} at ${interview.company.name} has been updated to "${finalStatus}".`,
        link: '/candidate/applications',
        metadata: { applicationId: application._id, status: finalStatus },
      });
    }
  } else {
    await createNotification({
      recipient: interview.candidate,
      type: 'feedback_added',
      title: 'Interview Evaluation Recorded',
      message: `Evaluation for ${interview.roundTitle} (${interview.job.title}) has been submitted.`,
      link: '/candidate/interviews',
      metadata: { interviewId: interview._id },
    });
  }

  res.status(201).json({
    success: true,
    message: 'Interview evaluation submitted.',
    feedback,
  });
});

const getApplicationFeedback = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.applicationId).populate('company');
  if (!application) throw new ApiError(404, 'Application not found.');

  const isOwner = String(application.candidate) === String(req.user._id);
  const isRecruiter =
    req.user.role === 'recruiter' && isRecruiterOfCompany(application.company, req.user._id);

  if (req.user.role !== 'admin' && !isOwner && !isRecruiter) {
    throw new ApiError(403, 'Not authorized to view interview feedback.');
  }

  const feedbacks = await InterviewFeedback.find({ application: application._id })
    .populate('interview', 'roundNumber roundTitle scheduledAt interviewType')
    .populate('reviewer', 'name role')
    .sort({ createdAt: 1 });

  res.json({ success: true, feedbacks });
});

module.exports = {
  scheduleInterview,
  updateInterview,
  cancelInterview,
  getMyInterviews,
  downloadInterviewIcs,
  addInterviewFeedback,
  getApplicationFeedback,
};
