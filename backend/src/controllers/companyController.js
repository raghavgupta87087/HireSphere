const Company = require('../models/Company');
const Job = require('../models/Job');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { logActivity } = require('../services/activityService');

const isRecruiterOfCompany = (company, userId) => {
  const idStr = String(userId);
  return (
    String(company.owner) === idStr ||
    (company.recruiters || []).some((r) => String(r) === idStr)
  );
};

const createCompany = asyncHandler(async (req, res) => {
  const { name, description, industry, location, website, size } = req.body;
  if (!name || !industry || !location) {
    throw new ApiError(400, 'Company name, industry, and location are required.');
  }

  const existingOwned = await Company.findOne({ owner: req.user._id });
  if (existingOwned) {
    throw new ApiError(409, 'You have already registered a company profile.');
  }

  const company = await Company.create({
    name,
    description,
    industry,
    location,
    website,
    size,
    owner: req.user._id,
    recruiters: [req.user._id],
    verificationStatus: 'pending',
  });

  await logActivity({
    actor: req.user._id,
    action: 'company_created',
    entityType: 'Company',
    entityId: company._id,
    summary: `Company "${company.name}" registered and awaiting verification`,
  });

  res.status(201).json({
    success: true,
    message: 'Company profile created and submitted for admin verification.',
    company,
  });
});

const getMyCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({
    $or: [{ owner: req.user._id }, { recruiters: req.user._id }],
  });
  res.json({ success: true, company });
});

const updateMyCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw new ApiError(404, 'Company not found.');

  if (req.user.role !== 'admin' && !isRecruiterOfCompany(company, req.user._id)) {
    throw new ApiError(403, 'Not authorized to update this company.');
  }

  const fields = ['name', 'description', 'industry', 'location', 'website', 'size'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) company[f] = req.body[f];
  });

  await company.save();
  res.json({
    success: true,
    message: 'Company profile updated.',
    company,
  });
});

const uploadCompanyLogo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload a logo image.');
  }

  const company = await Company.findById(req.params.id);
  if (!company) throw new ApiError(404, 'Company not found.');

  if (req.user.role !== 'admin' && !isRecruiterOfCompany(company, req.user._id)) {
    throw new ApiError(403, 'Not authorized to update this company logo.');
  }

  company.logoUrl = `/uploads/images/${req.file.filename}`;
  await company.save();

  res.json({
    success: true,
    message: 'Company logo updated.',
    company,
  });
});

const listPublicCompanies = asyncHandler(async (req, res) => {
  const companies = await Company.find({
    isActive: true,
    verificationStatus: 'approved',
  })
    .select('name slug logoUrl industry location size website description')
    .sort({ name: 1 });

  res.json({ success: true, companies });
});

const getCompanyById = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id).select(
    'name slug logoUrl industry location size website description verificationStatus'
  );
  if (!company) throw new ApiError(404, 'Company not found.');

  const openJobs = await Job.find({
    company: company._id,
    status: 'open',
    moderationStatus: 'approved',
  }).sort({ createdAt: -1 });

  res.json({ success: true, company, openJobs });
});

module.exports = {
  createCompany,
  getMyCompany,
  updateMyCompany,
  uploadCompanyLogo,
  listPublicCompanies,
  getCompanyById,
  isRecruiterOfCompany,
};
