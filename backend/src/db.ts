import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

// Prisma singleton — shared across all routes
// In production (serverless), consider connection pooling
export const prisma = new PrismaClient();
