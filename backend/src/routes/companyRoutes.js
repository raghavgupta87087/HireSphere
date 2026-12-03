const express = require('express');
const {
  createCompany,
  getMyCompany,
  updateMyCompany,
  uploadCompanyLogo,
  listPublicCompanies,
  getCompanyById,
} = require('../controllers/companyController');
const { protect, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.get('/', listPublicCompanies);
router.get('/mine', protect, authorize('recruiter'), getMyCompany);
router.post('/', protect, authorize('recruiter'), createCompany);
router.get('/:id', validateObjectId('id'), getCompanyById);
router.put('/:id', protect, authorize('recruiter', 'admin'), validateObjectId('id'), updateMyCompany);
router.post(
  '/:id/logo',
  protect,
  authorize('recruiter', 'admin'),
  validateObjectId('id'),
  uploadImage.single('logo'),
  uploadCompanyLogo
);

module.exports = router;
