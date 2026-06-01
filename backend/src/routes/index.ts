// PostDump Backend — Route Registry
import express from 'express';
import path from 'path';
import { authOptional } from '../middleware/auth';

import ideasRoutes from './ideas';
import draftsRoutes from './drafts';
import scheduleRoutes from './schedule';
import toneRoutes from './tone';
import replyRoutes from './replies';
import postsRoutes from './posts';
import authRoutes from './auth';
import feedbackRoutes from './feedback';
import riskRoutes from './risk';
import scrapeRoutes from './scrape';
import searchRoutes from './search';

import voiceRoutes from './voice';
import uploadRoutes from './upload';

export function registerRoutes(app: express.Application) {
  // Serve uploaded files statically
  app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
  
  // Auth middleware on all API routes (skip auth routes themselves)
  app.use('/api/v1', (req, _res, next) => {
    if (req.path.startsWith('/auth') || req.path === '/health') return next();
    authOptional(req, _res, next);
  });

  app.use('/api/v1/ideas/voice', voiceRoutes);
  app.use('/api/v1/ideas', ideasRoutes);
  app.use('/api/v1/drafts', draftsRoutes);
  app.use('/api/v1/schedule', scheduleRoutes);
  app.use('/api/v1/tone-profile', toneRoutes);
  app.use('/api/v1/replies', replyRoutes);
  app.use('/api/v1/posts', postsRoutes);
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/feedback', feedbackRoutes);
  app.use('/api/v1/risk', riskRoutes);
  app.use('/api/v1/scrape', scrapeRoutes);
  app.use('/api/v1/search', searchRoutes);
  app.use('/api/v1/upload', uploadRoutes);
}
