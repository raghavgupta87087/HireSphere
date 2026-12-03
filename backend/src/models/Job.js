const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      maxlength: 140,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
    },
    responsibilities: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    qualifications: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    jobType: {
      type: String,
      enum: ['full-time', 'part-time', 'contract', 'internship', 'remote'],
      required: true,
      index: true,
    },
    workMode: {
      type: String,
      enum: ['onsite', 'remote', 'hybrid'],
      default: 'onsite',
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      index: true,
    },
    experienceLevel: {
      type: String,
      enum: ['entry', 'mid', 'senior', 'lead'],
      default: 'mid',
      index: true,
    },
    minExperienceYears: { type: Number, default: 0, min: 0 },
    maxExperienceYears: { type: Number, default: 10, min: 0 },
    salaryRange: {
      min: { type: Number, default: 0, min: 0 },
      max: { type: Number, default: 0, min: 0 },
      currency: { type: String, default: 'USD' },
      period: { type: String, enum: ['yearly', 'monthly', 'hourly'], default: 'yearly' },
    },
    requiredSkills: {
      type: [{ type: String, trim: true }],
      default: [],
      index: true,
    },
    deadline: {
      type: Date,
      required: [true, 'Application deadline is required'],
    },
    vacancyCount: {
      type: Number,
      default: 1,
      min: [1, 'Vacancy count must be at least 1'],
    },
    status: {
      type: String,
      enum: ['open', 'closed', 'draft', 'removed'],
      default: 'open',
      index: true,
    },
    moderationStatus: {
      type: String,
      enum: ['approved', 'pending', 'rejected'],
      default: 'approved',
      index: true,
    },
    moderationReason: { type: String, default: '' },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicantCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

jobSchema.index({ title: 'text', description: 'text', requiredSkills: 'text', location: 'text' });
jobSchema.index({ status: 1, moderationStatus: 1, createdAt: -1 });

module.exports = mongoose.model('Job', jobSchema);
