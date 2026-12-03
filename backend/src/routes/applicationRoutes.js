const express = require('express');
const {
  applyToJob,
  getMyApplications,
  getJobApplications,
  getCompanyApplications,
  getApplicationById,
  updateApplicationStatus,
  addRecruiterNote,
  generateAndDownloadOfferLetter,
} = require('../controllers/applicationController');
const { protect, authorize } = require('../middleware/auth');
const { uploadResume } = require('../middleware/upload');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.get('/mine', protect, authorize('candidate'), getMyApplications);
router.get('/company', protect, authorize('recruiter'), getCompanyApplications);
router.get(
  '/job/:jobId',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('jobId'),
  getJobApplications
);
router.post(
  '/job/:jobId',
  protect,
  authorize('candidate'),
  validateObjectId('jobId'),
  uploadResume.single('resume'),
  applyToJob
);

router.get('/:id', protect, validateObjectId('id'), getApplicationById);
router.patch(
  '/:id/status',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('id'),
  updateApplicationStatus
);
router.post(
  '/:id/notes',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('id'),
  addRecruiterNote
);
router.get('/:id/offer-letter', protect, validateObjectId('id'), generateAndDownloadOfferLetter);
router.post(
  '/:id/offer-letter',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('id'),
  generateAndDownloadOfferLetter
);

module.exports = router;
