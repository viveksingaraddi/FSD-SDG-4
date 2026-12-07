import type { IncomingMessage, ServerResponse } from 'node:http';
import { app } from '../apps/api/src/server.js';

/**
 * Vercel Serverless catch-all entrypoint for all `/api/*` and `/health` routes.
 * Reuses the existing Express modular monolith without duplicating backend logic.
 */
export default function handler(req: IncomingMessage, res: ServerResponse): void {
  app(req, res);
}
