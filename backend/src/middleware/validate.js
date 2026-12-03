const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return next(new ApiError(400, `Invalid ${paramName} parameter.`));
  }
  next();
};

const requireFields = (fields = []) => (req, res, next) => {
  const missing = fields.filter((field) => {
    const val = req.body[field];
    return val === undefined || val === null || (typeof val === 'string' && val.trim() === '');
  });
  if (missing.length > 0) {
    return next(
      new ApiError(400, `Missing required fields: ${missing.join(', ')}`, missing.map((f) => ({
        field: f,
        message: `${f} is required`,
      })))
    );
  }
  next();
};

module.exports = { validateObjectId, requireFields };
