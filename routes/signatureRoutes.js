
const express = require('express');
const multer = require('multer');

const { protect } = require('../middleware/authMiddleware');

const {
  uploadSignature,
  saveAuthorizedSignature,
} = require('../controllers/signatureController');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'image/png') {
      const err = new Error('Only PNG signature images are allowed');
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

router.use(protect);

router.post('/upload', upload.single('signature'), uploadSignature);

router.put('/authorized', saveAuthorizedSignature);

module.exports = router;
