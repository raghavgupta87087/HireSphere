const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const JWT_SECRET = () => process.env.JWT_SECRET || 'hiresphere-dev-secret-change-me';

const signToken = (userId) =>
  jwt.sign({ id: userId }, JWT_SECRET(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET());
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired authentication token.');
  }

  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw new ApiError(401, 'User belonging to this token no longer exists.');
  }
  if (!user.isActive || user.isSuspended) {
    throw new ApiError(
      403,
      user.isSuspended
        ? `Your account has been suspended. ${user.suspensionReason || ''}`.trim()
        : 'Your account is deactivated. Contact support.'
    );
  }

  req.user = user;
  next();
});

const optionalAuth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, JWT_SECRET());
    const user = await User.findById(decoded.id).select('-password');
    if (user && user.isActive && !user.isSuspended) {
      req.user = user;
    }
  } catch (err) {
    // Ignore invalid optional tokens so public endpoints remain accessible
  }
  next();
});

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(
      new ApiError(403, `Access denied. Required role: ${roles.join(' or ')}.`)
    );
  }
  next();
};

module.exports = { signToken, protect, optionalAuth, authorize };
