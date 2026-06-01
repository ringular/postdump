import { Request, Response, Router } from 'express';
import multer from 'multer';
import { writeFileSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { prisma } from '../db';
import { getOpenAI } from './ideas';

const router = Router();

// Memory storage (short audio clips, discard after transcription)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

/**
 * POST /api/v1/ideas/voice
 * Multipart upload of audio file → Whisper transcription → IdeaCard
 */
router.post('/', upload.single('audio'), async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.body.userId as string;
    const file = req.file;

    if (!file) {
      res.status(400).json({ error: 'No audio file uploaded' });
      return;
    }
    if (!userId) {
      res.status(400).json({ error: 'userId required' });
      return;
    }

    // Ensure user exists
    await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: { id: userId },
    });

    // Write buffer to temp file (OpenAI SDK needs a stream)
    const tmpPath = join(tmpdir(), `voice-${Date.now()}.m4a`);
    writeFileSync(tmpPath, file.buffer);

    // Transcribe via Whisper (OpenRouter compatible)
    let transcript = '';
    try {
      const openai = getOpenAI();
      const transcription = await openai.audio.transcriptions.create({
        file: require('fs').createReadStream(tmpPath),
        model: 'openai/whisper-1',
      });
      transcript = (transcription as any)?.text || '';
    } catch (transErr: any) {
      console.warn('[voice] Whisper transcription failed:', transErr.message);
      console.warn('[voice] Falling back to "__MOCK_VOICE_CAPTION__".  Set a real OPENAI_API_KEY for actual transcription.');
      // Fallback: read first few KB of file as hex so user sees something happened
      const raw = require('fs').readFileSync(tmpPath).slice(0, 100).toString('hex');
      transcript = `Voice note (mock transcription — set OPENAI_API_KEY for real Whisper). File hash: ${raw.slice(0,20)}`;
    } finally {
      try { unlinkSync(tmpPath); } catch (_) { /* ignore cleanup errors */ }
    }
    if (!transcript.trim()) {
      res.status(422).json({ error: 'Transcription failed — no speech detected' });
      return;
    }

    // Create idea card from transcript
    const idea = await prisma.ideaCard.create({
      data: {
        userId,
        inputType: 'voice',
        rawContent: transcript,
        status: 'syncing',
      },
    });

    res.status(201).json({
      success: true,
      ideaId: idea.id,
      transcript,
      message: 'Voice transcribed. Use POST /ideas/:id/generate to run AI.',
    });
  } catch (err: any) {
    console.error('[voice POST]', err);
    res.status(500).json({ error: err.message || 'Transcription failed' });
  }
});

export default router;
