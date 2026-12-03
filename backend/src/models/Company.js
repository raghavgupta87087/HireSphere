const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: 120,
      index: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    logoUrl: { type: String, default: '' },
    description: { type: String, trim: true, default: '' },
    industry: { type: String, trim: true, required: [true, 'Industry is required'], index: true },
    location: { type: String, trim: true, required: [true, 'Location is required'], index: true },
    website: { type: String, trim: true, default: '' },
    size: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-500', '500+'],
      default: '11-50',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recruiters: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, default: '' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

companySchema.pre('validate', function (next) {
  if (this.name && !this.slug) {
    const base = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    this.slug = `${base}-${Date.now().toString(36).slice(-4)}`;
  }
  next();
});

module.exports = mongoose.model('Company', companySchema);
