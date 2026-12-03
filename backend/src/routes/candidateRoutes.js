const express = require('express');
const {
  getMyProfile,
  updateMyProfile,
  uploadResume,
  parseExistingOrUploadedResume,
  uploadProfilePicture,
  getCandidatePublicProfile,
} = require('../controllers/candidateController');
const { protect, authorize } = require('../middleware/auth');
const { uploadResume: multerResume, uploadImage } = require('../middleware/upload');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.get('/profile', protect, authorize('candidate'), getMyProfile);
router.put('/profile', protect, authorize('candidate'), updateMyProfile);
router.post(
  '/profile/resume',
  protect,
  authorize('candidate'),
  multerResume.single('resume'),
  uploadResume
);
router.post(
  '/profile/parse-resume',
  protect,
  authorize('candidate'),
  multerResume.single('resume'),
  parseExistingOrUploadedResume
);
router.post(
  '/profile/avatar',
  protect,
  authorize('candidate'),
  uploadImage.single('avatar'),
  uploadProfilePicture
);

router.get(
  '/:userId/profile',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('userId'),
  getCandidatePublicProfile
);

module.exports = router;
