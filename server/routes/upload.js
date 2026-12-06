/**
 * يُسَر — رفع الصور (صورة شخصية / صورة منشور)
 * POST /api/upload?type=avatar|post   (multipart: file)
 * يرجّع { url } لاستخدامه في avatar_url أو image_url
 */
const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { requireAuth } = require('../auth');

const ROOT = path.join(__dirname, '..', '..', 'public', 'uploads');
const DIRS = { avatar: 'avatars', post: 'posts' };
const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
  destination(req, _file, cb) {
    const sub = DIRS[req.query.type] || 'posts';
    const dir = path.join(ROOT, sub);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(_req, file, cb) {
    cb(null, crypto.randomBytes(10).toString('hex') + (ALLOWED[file.mimetype] || '.jpg'));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED[file.mimetype]) return cb(new Error('الصيغة غير مدعومة — JPG أو PNG أو WEBP'));
    cb(null, true);
  },
});

router.post('/', requireAuth, (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'حجم الصورة أكبر من 4 ميجا' : err.message;
      return res.status(400).json({ error: msg });
    }
    if (!req.file) return res.status(400).json({ error: 'ما وصلت صورة' });
    const type = DIRS[req.query.type] ? req.query.type : 'post';
    res.status(201).json({ url: '/uploads/' + DIRS[type] + '/' + req.file.filename });
  });
});

module.exports = router;
