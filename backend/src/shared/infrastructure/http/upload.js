/**
 * Multer config for consignment photos and OR/CR documents.
 *
 * Files land in server/uploads/ (gitignored) under randomised names, so a
 * crafted filename can never escape the directory or overwrite anything.
 */
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { config } = require('../config/env.js');
const { AppError } = require('./errors.js');

const uploadDir = path.resolve(__dirname, '..', '..', '..', '..', '..', config.uploads.dir);
try {
  fs.mkdirSync(uploadDir, { recursive: true });
} catch (err) {
  console.warn(
    `[upload] could not create ${uploadDir}: ${err.message} — uploads will fail until the directory exists`
  );
}

const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = EXT_BY_MIME[file.mimetype] || '.bin';
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`);
  },
});

function fileFilter(req, file, cb) {
  if (!EXT_BY_MIME[file.mimetype]) {
    return cb(
      AppError.badRequest('Unsupported file type. Use JPG, PNG, WebP or PDF.', {
        photos: `${file.originalname} is not an image or PDF.`,
      })
    );
  }
  return cb(null, true);
}

const uploader = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.uploads.maxMb * 1024 * 1024,
    files: config.uploads.maxFiles,
  },
});

/** Accepts car photos (field: `photos`) plus an optional OR/CR (`documents`). */
const sellUpload = uploader.fields([
  { name: 'photos', maxCount: 10 },
  { name: 'documents', maxCount: 1 },
]);

/** Wraps multer so its errors become the standard envelope. */
function handleUpload(middleware) {
  return function run(req, res, next) {
    middleware(req, res, (err) => {
      if (!err) return next();
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new AppError(
            'FILE_TOO_LARGE',
            `Each file must be ${config.uploads.maxMb} MB or smaller.`,
            413
          )
        );
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(
          new AppError(
            'TOO_MANY_FILES',
            `At most ${config.uploads.maxFiles} files are allowed.`,
            413
          )
        );
      }
      return next(err);
    });
  };
}

module.exports = { uploadDir, sellUpload, handleUpload };
