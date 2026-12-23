const path = require('path');
const fs = require('fs');
const multer = require('multer');

const uploadsDir = path.resolve(__dirname, '../../uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ext && ext.length <= 10 ? ext : '.dat';
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `doc-${unique}${safeExt}`);
  },
});

const allowedMime = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'text/plain',
]);

function fileFilter(req, file, cb) {
  if (!file || allowedMime.has(file.mimetype)) {
    return cb(null, true);
  }
  const err = new Error('Unsupported file format. Upload JPG, PNG, WEBP, or PDF files.');
  err.statusCode = 400;
  return cb(err, false);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

module.exports = { upload, uploadsDir };
