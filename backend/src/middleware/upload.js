const fs = require('fs');
const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

const getUploadRoot = () => path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');

const createDiskStorage = (subFolder) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      const target = path.join(getUploadRoot(), subFolder);
      ensureDir(target);
      cb(null, target);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeBase = path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}-${safeBase}${ext}`);
    },
  });

const pdfFileFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname).toLowerCase() === '.pdf';
  if (!isPdfMime || !isPdfExt) {
    return cb(new ApiError(400, 'Only PDF files are allowed for resumes.'), false);
  }
  cb(null, true);
};

const imageFileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedMimes.includes(file.mimetype)) {
    return cb(new ApiError(400, 'Only JPG, PNG, WEBP, or GIF images are allowed.'), false);
  }
  cb(null, true);
};

const uploadResume = multer({
  storage: createDiskStorage('resumes'),
  fileFilter: pdfFileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

const uploadImage = multer({
  storage: createDiskStorage('images'),
  fileFilter: imageFileFilter,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3 MB
});

module.exports = { uploadResume, uploadImage, getUploadRoot };
