const multer = require('multer');
const AppError = require('../errors/app-error');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: 1024 * 1024, fields: 0 },
}).single('cover');

function readCover(req, res, next) {
  upload(req, res, (error) => {
    if (error?.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError(413, 'COVER_TOO_LARGE', 'Choose an image no larger than 1 MB.'));
    }
    if (error || !req.file) return next(AppError.badRequest('INVALID_COVER', 'Send one image in the cover field.'));
    const { buffer, mimetype } = req.file;
    if (mimetype === 'image/png' && buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
      req.file.extension = 'png';
    } else if (mimetype === 'image/jpeg' && buffer.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) {
      req.file.extension = 'jpg';
    } else {
      return next(AppError.badRequest('INVALID_COVER', 'Use a PNG or JPEG image.'));
    }
    return next();
  });
}

module.exports = readCover;
