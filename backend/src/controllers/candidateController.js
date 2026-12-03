const path = require('path');
const CandidateProfile = require('../models/CandidateProfile');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseResumeFile } = require('../services/resumeParserService');

const ensureProfile = async (userId) => {
  let profile = await CandidateProfile.findOne({ user: userId }).populate(
    'user',
    'name email avatarUrl role'
  );
  if (!profile) {
    profile = await CandidateProfile.create({ user: userId });
    profile = await CandidateProfile.findById(profile._id).populate(
      'user',
      'name email avatarUrl role'
    );
  }
  return profile;
};

const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await ensureProfile(req.user._id);
  res.json({ success: true, profile });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  let profile = await CandidateProfile.findOne({ user: req.user._id });
  if (!profile) {
    profile = new CandidateProfile({ user: req.user._id });
  }

  const updatableFields = [
    'headline',
    'phone',
    'location',
    'summary',
    'skills',
    'totalExperienceYears',
    'education',
    'experience',
    'certifications',
    'projects',
    'achievements',
    'socialLinks',
  ];

  updatableFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      profile[field] = req.body[field];
    }
  });

  if (req.body.name && String(req.body.name).trim().length >= 2) {
    await User.findByIdAndUpdate(req.user._id, { name: String(req.body.name).trim() });
  }

  await profile.save();
  const populated = await CandidateProfile.findById(profile._id).populate(
    'user',
    'name email avatarUrl role'
  );

  res.json({
    success: true,
    message: 'Candidate profile updated.',
    profile: populated,
  });
});

const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload a PDF resume file.');
  }

  let profile = await CandidateProfile.findOne({ user: req.user._id });
  if (!profile) {
    profile = new CandidateProfile({ user: req.user._id });
  }

  const publicUrl = `/uploads/resumes/${req.file.filename}`;
  profile.resume = {
    url: publicUrl,
    originalName: req.file.originalname,
    fileName: req.file.filename,
    mimeType: req.file.mimetype,
    size: req.file.size,
    uploadedAt: new Date(),
  };

  await profile.save();

  let parsedSuggestions = null;
  if (req.query.parse === 'true') {
    try {
      parsedSuggestions = await parseResumeFile(req.file.path);
    } catch (err) {
      parsedSuggestions = null;
    }
  }

  const populated = await CandidateProfile.findById(profile._id).populate(
    'user',
    'name email avatarUrl role'
  );

  res.json({
    success: true,
    message: 'Resume uploaded successfully.',
    profile: populated,
    parsedSuggestions,
  });
});

const parseExistingOrUploadedResume = asyncHandler(async (req, res) => {
  let filePath = req.file ? req.file.path : null;

  if (!filePath) {
    const profile = await CandidateProfile.findOne({ user: req.user._id });
    if (!profile?.resume?.fileName) {
      throw new ApiError(400, 'Upload a PDF resume first to parse details.');
    }
    filePath = path.resolve(
      process.cwd(),
      process.env.UPLOAD_DIR || 'uploads',
      'resumes',
      profile.resume.fileName
    );
  }

  const extracted = await parseResumeFile(filePath);
  res.json({
    success: true,
    message: 'Resume parsed. Review suggestions before saving to your profile.',
    extracted,
  });
});

const uploadProfilePicture = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload an image file.');
  }

  const publicUrl = `/uploads/images/${req.file.filename}`;
  let profile = await CandidateProfile.findOne({ user: req.user._id });
  if (!profile) {
    profile = new CandidateProfile({ user: req.user._id });
  }
  profile.profilePictureUrl = publicUrl;
  await profile.save();

  await User.findByIdAndUpdate(req.user._id, { avatarUrl: publicUrl });

  res.json({
    success: true,
    message: 'Profile picture updated.',
    profilePictureUrl: publicUrl,
    profile,
  });
});

const getCandidatePublicProfile = asyncHandler(async (req, res) => {
  const profile = await CandidateProfile.findOne({ user: req.params.userId }).populate(
    'user',
    'name email avatarUrl role createdAt'
  );
  if (!profile) {
    throw new ApiError(404, 'Candidate profile not found.');
  }
  res.json({ success: true, profile });
});

module.exports = {
  getMyProfile,
  updateMyProfile,
  uploadResume,
  parseExistingOrUploadedResume,
  uploadProfilePicture,
  getCandidatePublicProfile,
};
