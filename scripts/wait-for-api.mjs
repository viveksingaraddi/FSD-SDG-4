#!/usr/bin/env node
/**
 * Dev bootstrap guard: waits for the API health endpoint before the Vite dev
 * server starts proxying `/api` and `/health` requests.
 *
 * Without this, Vite becomes ready in a few hundred milliseconds while the API
 * (tsx + Prisma) needs a few seconds to boot. Any page the browser opens in
 * that window floods the terminal with `http proxy error ... ECONNREFUSED`
 * stack traces for every student/admin request. Waiting removes that race.
 *
 * Usage:
 *   node scripts/wait-for-api.mjs                     # wait, fail on timeout
 *   API_WAIT_TIMEOUT_MS=60000 node scripts/...        # custom timeout
 *   ALLOW_MISSING_API=1 node scripts/...              # warn instead of failing
 */

const healthUrl = (process.env.API_HEALTH_URL ?? 'http://localhost:3001/health').trim();
const timeoutMs = Number(process.env.API_WAIT_TIMEOUT_MS ?? 30_000);
const pollIntervalMs = 500;
const allowMissingApi = process.env.ALLOW_MISSING_API === '1';

const startedAt = Date.now();

function log(message) {
  process.stdout.write(`[wait-for-api] ${message}\n`);
}

function apiHint() {
  return [
    'The API is not reachable at ' + healthUrl + '.',
    '',
    'Start the whole stack from the repository root:',
    '  pnpm dev',
    '',
    'Or start the API in a separate terminal:',
    '  pnpm --filter @fsd-sdg4/api dev',
    '',
    'If you only need the UI without a backend, set ALLOW_MISSING_API=1.',
  ].join('\n');
}

async function isHealthy() {
  try {
    const response = await fetch(healthUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(2_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForApi() {
  log(`waiting for ${healthUrl} (timeout ${Math.round(timeoutMs / 1000)}s)...`);

  while (Date.now() - startedAt < timeoutMs) {
    if (await isHealthy()) {
      log(`API is healthy after ${Date.now() - startedAt}ms — starting Vite.`);
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }

  return false;
}

const ready = await waitForApi();

if (ready) {
  process.exit(0);
}

if (allowMissingApi) {
  log(`API still unreachable — starting Vite anyway because ALLOW_MISSING_API=1.`);
  log('API requests will fail until the backend is running.');
  process.exit(0);
}

process.stderr.write(`\n[wait-for-api] ${apiHint()}\n\n`);
process.exit(1);
