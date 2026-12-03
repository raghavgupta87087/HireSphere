const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recruiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    roundNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    roundTitle: {
      type: String,
      required: [true, 'Round title is required'],
      trim: true,
      default: 'Round 1',
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Interview date and time is required'],
      index: true,
    },
    durationMinutes: {
      type: Number,
      default: 45,
      min: 15,
      max: 240,
    },
    interviewType: {
      type: String,
      enum: ['video', 'phone', 'onsite', 'technical', 'hr'],
      default: 'video',
    },
    meetingLinkOrLocation: {
      type: String,
      required: [true, 'Meeting link or location is required'],
      trim: true,
    },
    interviewers: [
      {
        name: { type: String, required: true, trim: true },
        email: { type: String, trim: true, default: '' },
        role: { type: String, trim: true, default: '' },
      },
    ],
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['scheduled', 'rescheduled', 'completed', 'cancelled'],
      default: 'scheduled',
      index: true,
    },
    cancellationReason: { type: String, default: '' },
  },
  { timestamps: true }
);

interviewSchema.index({ candidate: 1, scheduledAt: 1 });
interviewSchema.index({ recruiter: 1, scheduledAt: 1 });

module.exports = mongoose.model('Interview', interviewSchema);
