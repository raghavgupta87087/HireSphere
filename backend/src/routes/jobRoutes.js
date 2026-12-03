const express = require('express');
const {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob,
  getRecruiterJobs,
  toggleSaveJob,
  getSavedJobs,
} = require('../controllers/jobController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.get('/', optionalAuth, getJobs);
router.get('/saved', protect, authorize('candidate'), getSavedJobs);
router.get('/recruiter/mine', protect, authorize('recruiter'), getRecruiterJobs);
router.post('/', protect, authorize('recruiter'), createJob);

router.get('/:id', optionalAuth, validateObjectId('id'), getJobById);
router.put('/:id', protect, authorize('recruiter', 'admin'), validateObjectId('id'), updateJob);
router.delete('/:id', protect, authorize('recruiter', 'admin'), validateObjectId('id'), deleteJob);
router.post('/:id/save', protect, authorize('candidate'), validateObjectId('id'), toggleSaveJob);

module.exports = router;
