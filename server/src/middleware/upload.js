const multer = require('multer');
const path = require('path');

const ALLOWED_EXTENSIONS = ['.pdf', '.docx'];
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/octet-stream', // Some browsers send this for .docx
];

const maxMb = Number(process.env.MAX_FILE_SIZE_MB) || 20;

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return cb(
      new Error('Invalid file type. Only PDF (.pdf) and Word (.docx) documents are accepted.'),
      false
    );
  }
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(
      new Error('Unsupported document MIME type. Please upload a valid PDF or DOCX file.'),
      false
    );
  }
  cb(null, true);
};

const uploadDocument = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxMb * 1024 * 1024,
  },
  fileFilter,
});

module.exports = { uploadDocument, ALLOWED_EXTENSIONS };
