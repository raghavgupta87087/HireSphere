const mongoose = require('mongoose');

const interviewFeedbackSchema = new mongoose.Schema(
  {
    interview: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      required: true,
      index: true,
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
      index: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    interviewerName: {
      type: String,
      required: true,
      trim: true,
    },
    scores: {
      technicalKnowledge: { type: Number, required: true, min: 0, max: 30 },
      problemSolving: { type: Number, required: true, min: 0, max: 25 },
      communication: { type: Number, required: true, min: 0, max: 20 },
      practicalSkills: { type: Number, required: true, min: 0, max: 15 },
      confidenceApproach: { type: Number, required: true, min: 0, max: 10 },
    },
    totalScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    recommendation: {
      type: String,
      enum: ['strong_hire', 'hire', 'hold', 'no_hire'],
      required: true,
    },
    remarks: {
      type: String,
      required: [true, 'Interview remarks are required'],
      trim: true,
    },
    isFinalDecision: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

interviewFeedbackSchema.pre('validate', function (next) {
  if (this.scores) {
    const s = this.scores;
    this.totalScore =
      Number(s.technicalKnowledge || 0) +
      Number(s.problemSolving || 0) +
      Number(s.communication || 0) +
      Number(s.practicalSkills || 0) +
      Number(s.confidenceApproach || 0);
  }
  next();
});

module.exports = mongoose.model('InterviewFeedback', interviewFeedbackSchema);
