import { aiConfig, isAiEnabled } from './ai.config.js';
import { purgeExpiredAiData } from './ai.service.js';
import { logger } from '../../shared/logging/logger.js';

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

/**
 * Periodically purges expired AI action proposals and conversations older than
 * the configured retention window. The timer is `unref`'d so it never keeps the
 * process alive on its own. Returns a stop function for graceful shutdown.
 */
export function startAiRetentionJob(intervalMs = SIX_HOURS_MS): () => void {
  if (!isAiEnabled()) {
    return () => undefined;
  }

  const timer = setInterval(() => {
    void purgeExpiredAiData()
      .then((result) => {
        if (result.conversations > 0 || result.actions > 0) {
          logger.info(result, 'Edvarq AI retention purge completed');
        }
      })
      .catch((error: unknown) => {
        logger.error({ err: error }, 'Edvarq AI retention purge failed');
      });
  }, intervalMs);

  timer.unref();

  logger.info(
    { intervalMs, retentionDays: aiConfig.retentionDays },
    'Edvarq AI retention job started',
  );

  return () => clearInterval(timer);
}
