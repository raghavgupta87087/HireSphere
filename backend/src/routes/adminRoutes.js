const express = require('express');
const {
  listUsers,
  updateUserStatus,
  listCompanies,
  verifyCompany,
  listAllJobs,
  moderateJob,
  createReport,
  listReports,
  resolveReport,
  getActivityLogs,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.post('/reports', protect, createReport);

router.use(protect, authorize('admin'));
router.get('/users', listUsers);
router.patch('/users/:id/status', validateObjectId('id'), updateUserStatus);
router.get('/companies', listCompanies);
router.patch('/companies/:id/verify', validateObjectId('id'), verifyCompany);
router.get('/jobs', listAllJobs);
router.patch('/jobs/:id/moderate', validateObjectId('id'), moderateJob);
router.get('/reports', listReports);
router.patch('/reports/:id', validateObjectId('id'), resolveReport);
router.get('/logs', getActivityLogs);

module.exports = router;
