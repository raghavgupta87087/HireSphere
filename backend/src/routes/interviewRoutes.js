const express = require('express');
const {
  scheduleInterview,
  updateInterview,
  cancelInterview,
  getMyInterviews,
  downloadInterviewIcs,
  addInterviewFeedback,
  getApplicationFeedback,
} = require('../controllers/interviewController');
const { protect, authorize } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.get('/mine', protect, authorize('candidate', 'recruiter'), getMyInterviews);
router.post('/', protect, authorize('recruiter', 'admin'), scheduleInterview);
router.get(
  '/application/:applicationId/feedback',
  protect,
  validateObjectId('applicationId'),
  getApplicationFeedback
);
router.put(
  '/:id',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('id'),
  updateInterview
);
router.patch(
  '/:id/cancel',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('id'),
  cancelInterview
);
router.get('/:id/ics', protect, validateObjectId('id'), downloadInterviewIcs);
router.post(
  '/:id/feedback',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('id'),
  addInterviewFeedback
);

module.exports = router;
