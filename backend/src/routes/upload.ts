// Photo upload route — accepts multipart image uploads, returns a URL the AI can use
import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';

// Use absolute path from project root, not __dirname which varies with ts-node
const PROJECT_ROOT = path.resolve(__dirname, '..');
const UPLOAD_DIR = path.join(PROJECT_ROOT, 'uploads');

// Ensure upload dir exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ── Image upload storage ──
const imageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `img-${uuidv4()}${ext}`);
  },
});

const imageUpload = multer({
  storage: imageStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(jpe?g|png|gif|webp|heic|heif)$/i;
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype;
    if (allowed.test(ext) || (mime && mime.startsWith('image/'))) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// ── Document upload storage (any file) ──
const docStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.bin';
    cb(null, `doc-${uuidv4()}${ext}`);
  },
});

const docUpload = multer({
  storage: docStorage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB for docs
});

// ── Voice/audio upload storage ──
const voiceStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.m4a';
    cb(null, `voice-${uuidv4()}${ext}`);
  },
});

const voiceUpload = multer({
  storage: voiceStorage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB for audio
  fileFilter: (_req, file, cb) => {
    const isAudio = file.mimetype?.startsWith('audio/') ||
      /\\.(m4a|mp3|wav|aac|ogg|flac|m4b|aiff)$/i.test(path.extname(file.originalname));
    if (isAudio) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed'));
    }
  },
});

const router = Router();

// POST /api/v1/upload — single image upload
router.post('/', imageUpload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No image file provided' });
      return;
    }

    const filename = req.file.filename;
    const imageUrl = `/uploads/${filename}`;

    res.json({
      success: true,
      imageUrl,
      filePath: req.file.path,
      mimeType: req.file.mimetype,
      size: req.file.size,
    });
  } catch (err: any) {
    console.error('[upload] error:', err.message);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// POST /api/v1/upload/document — any file with text extraction
router.post('/document', docUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file provided' });
      return;
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    let extractedText = '';

    // Extract text based on file type
    const textExts = ['.txt', '.md', '.markdown', '.csv', '.json', '.xml', '.html', '.htm', '.yaml', '.yml', '.log'];
    if (textExts.includes(ext)) {
      extractedText = fs.readFileSync(req.file.path, 'utf-8');
    } else if (ext === '.pdf') {
      try {
        const pdfParse = require('pdf-parse');
        const dataBuffer = fs.readFileSync(req.file.path);
        const pdfData = await pdfParse(dataBuffer);
        extractedText = pdfData.text || '';
      } catch (pdfErr: any) {
        console.warn('[upload/document] pdf-parse failed:', pdfErr.message);
        extractedText = '';
      }
    }

    const fileUrl = `/uploads/${req.file.filename}`;

    res.json({
      success: true,
      fileUrl,
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      size: req.file.size,
      extractedText,
    });
  } catch (err: any) {
    console.error('[upload/document] error:', err.message);
    res.status(500).json({ error: 'Document upload failed' });
  }
});

// POST /api/v1/upload/voice — audio recording upload
router.post('/voice', voiceUpload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No audio file provided' });
      return;
    }

    const fileUrl = `/uploads/${req.file.filename}`;

    res.json({
      success: true,
      fileUrl,
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      size: req.file.size,
    });
  } catch (err: any) {
    console.error('[upload/voice] error:', err.message);
    res.status(500).json({ error: 'Voice upload failed' });
  }
});

export default router;