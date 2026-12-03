const crypto = require('crypto');
const User = require('../models/User');
const CandidateProfile = require('../models/CandidateProfile');
const Company = require('../models/Company');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../middleware/auth');
const { sendEmail } = require('../utils/email');
const { logActivity } = require('../services/activityService');

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatarUrl: user.avatarUrl,
  isActive: user.isActive,
  isSuspended: user.isSuspended,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
});

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'candidate' } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }
  if (!['candidate', 'recruiter'].includes(role)) {
    throw new ApiError(400, 'Role must be either candidate or recruiter.');
  }
  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role,
  });

  if (role === 'candidate') {
    await CandidateProfile.create({ user: user._id });
  }

  await logActivity({
    actor: user._id,
    action: 'user_registered',
    entityType: 'User',
    entityId: user._id,
    summary: `${user.name} registered as ${user.role}`,
  });

  const token = signToken(user._id);
  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    token,
    user: sanitizeUser(user),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Please contact support or reactivate.');
  }
  if (user.isSuspended) {
    throw new ApiError(
      403,
      `Account is suspended. ${user.suspensionReason || ''}`.trim()
    );
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user._id);
  res.json({
    success: true,
    message: 'Login successful.',
    token,
    user: sanitizeUser(user),
  });
});

const getMe = asyncHandler(async (req, res) => {
  let profile = null;
  let company = null;

  if (req.user.role === 'candidate') {
    profile = await CandidateProfile.findOne({ user: req.user._id });
  } else if (req.user.role === 'recruiter') {
    company = await Company.findOne({
      $or: [{ owner: req.user._id }, { recruiters: req.user._id }],
    });
  }

  res.json({
    success: true,
    user: sanitizeUser(req.user),
    profile,
    company,
  });
});

const updateAccount = asyncHandler(async (req, res) => {
  const { name, currentPassword, newPassword, isActive } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!user) throw new ApiError(404, 'User not found.');

  if (name !== undefined) {
    if (String(name).trim().length < 2) {
      throw new ApiError(400, 'Name must be at least 2 characters.');
    }
    user.name = String(name).trim();
  }

  if (typeof isActive === 'boolean') {
    user.isActive = isActive;
  }

  if (newPassword) {
    if (!currentPassword || !(await user.comparePassword(currentPassword))) {
      throw new ApiError(400, 'Current password is incorrect.');
    }
    if (newPassword.length < 6) {
      throw new ApiError(400, 'New password must be at least 6 characters.');
    }
    user.password = newPassword;
  }

  await user.save();

  res.json({
    success: true,
    message: 'Account updated successfully.',
    user: sanitizeUser(user),
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new ApiError(400, 'Email is required.');
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) {
    // Do not leak whether an email exists
    return res.json({
      success: true,
      message: 'If an account exists for that email, a password reset link has been sent.',
    });
  }

  const rawToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${rawToken}`;
  const emailResult = await sendEmail({
    to: user.email,
    subject: 'HireSphere Password Reset',
    text: `You requested a password reset. Use this link within 1 hour: ${resetUrl}`,
  });

  res.json({
    success: true,
    message: 'If an account exists for that email, a password reset link has been sent.',
    ...(process.env.NODE_ENV !== 'production' && emailResult.preview ? { resetToken: rawToken } : {}),
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!password || password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters.');
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Password reset token is invalid or has expired.');
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Password has been reset successfully. You can now log in.',
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateAccount,
  forgotPassword,
  resetPassword,
};
