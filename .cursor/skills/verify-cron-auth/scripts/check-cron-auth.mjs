#!/usr/bin/env node
/**
 * Exhaustive auth-gate check for the two cron routes.
 * Starts an isolated Next.js server; never talks to port 3000.
 */
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import net from 'node:net';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const PORT = Number(process.env.PSD_CRON_VERIFY_PORT || 3011);
const BASE = `http://127.0.0.1:${PORT}`;
const SECRET = 'formal-verify-cron-secret';
const STATE_DIR = process.env.PSD_CRON_VERIFY_STATE || '/tmp/psd-cron-verify';
const ROUTES = ['/api/cron/fetch-feeds', '/api/cron/cleanup'];

mkdirSync(STATE_DIR, { recursive: true });

function fail(message) {
  console.error(`check-cron-auth: ${message}`);
  process.exit(1);
}

function portFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    server.listen(port, '127.0.0.1');
  });
}

async function waitReady(child) {
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) fail(`server exited early; see ${STATE_DIR}/server.log`);
    try {
      const res = await fetch(`${BASE}/api/feeds`);
      if (res.ok) return;
    } catch {
      // still starting
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  fail(`timed out waiting for ${BASE}`);
}

async function hit(path, headers) {
  const res = await fetch(`${BASE}${path}`, { headers });
  const text = await res.text();
  return { status: res.status, text };
}

function casesFor(secretConfigured) {
  const cases = [
    { id: 'missing-header', headers: {}, expectUnauthorized: true },
    { id: 'empty-header', headers: { authorization: '' }, expectUnauthorized: true },
    { id: 'raw-secret', headers: { authorization: SECRET }, expectUnauthorized: true },
    { id: 'wrong-scheme', headers: { authorization: `Basic ${SECRET}` }, expectUnauthorized: true },
    { id: 'wrong-token', headers: { authorization: 'Bearer wrong-secret' }, expectUnauthorized: true },
    { id: 'bearer-prefix-only', headers: { authorization: 'Bearer ' }, expectUnauthorized: true },
    { id: 'correct-bearer', headers: { authorization: `Bearer ${SECRET}` }, expectUnauthorized: !secretConfigured },
  ];
  return cases;
}

async function main() {
  if (PORT === 3000) fail('refusing to use port 3000');
  if (!(await portFree(PORT))) fail(`port ${PORT} is already in use`);

  const log = createWriteStream(join(STATE_DIR, 'server.log'));
  const child = spawn(
    join(ROOT, 'node_modules/.bin/next'),
    ['dev', '--port', String(PORT), '--hostname', '127.0.0.1'],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        CRON_SECRET: SECRET,
        // Empty values override .env.local so an authorized request cannot write or delete feed_items.
        NEXT_PUBLIC_SUPABASE_URL: '',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
        SUPABASE_SERVICE_ROLE_KEY: '',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  writeFileSync(join(STATE_DIR, 'server.pid'), String(child.pid));

  const results = [];
  try {
    await waitReady(child);

    for (const route of ROUTES) {
      for (const testCase of casesFor(true)) {
        const got = await hit(route, testCase.headers);
        const unauthorized = got.status === 401;
        const pass = testCase.expectUnauthorized ? unauthorized : !unauthorized && got.status < 500;
        results.push({
          route,
          case: testCase.id,
          status: got.status,
          expectUnauthorized: testCase.expectUnauthorized,
          pass,
          bodyPreview: got.text.slice(0, 120),
        });
      }
    }

    // Missing CRON_SECRET must reject even a well-formed bearer. Restart with the secret unset.
    child.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 1000));
    if (!(await portFree(PORT))) fail(`port ${PORT} still busy after stop`);

    const child2 = spawn(
      join(ROOT, 'node_modules/.bin/next'),
      ['dev', '--port', String(PORT), '--hostname', '127.0.0.1'],
      {
        cwd: ROOT,
        env: {
          ...process.env,
          CRON_SECRET: '',
          NEXT_PUBLIC_SUPABASE_URL: '',
          NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
          SUPABASE_SERVICE_ROLE_KEY: '',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );
    child2.stdout.pipe(log);
    child2.stderr.pipe(log);
    writeFileSync(join(STATE_DIR, 'server.pid'), String(child2.pid));
    try {
      await waitReady(child2);
      for (const route of ROUTES) {
        const got = await hit(route, { authorization: `Bearer ${SECRET}` });
        results.push({
          route,
          case: 'secret-unset',
          status: got.status,
          expectUnauthorized: true,
          pass: got.status === 401,
          bodyPreview: got.text.slice(0, 120),
        });
      }
    } finally {
      child2.kill('SIGTERM');
    }
  } finally {
    if (child.exitCode === null) child.kill('SIGTERM');
  }

  const reportPath = join(STATE_DIR, 'report.json');
  writeFileSync(reportPath, JSON.stringify({ base: BASE, results }, null, 2));
  const failed = results.filter((r) => !r.pass);
  for (const row of results) {
    console.log(`${row.pass ? 'PASS' : 'FAIL'} ${row.route} ${row.case} status=${row.status}`);
  }
  console.log(`report=${reportPath}`);
  if (failed.length) {
    fail(`${failed.length} case(s) failed`);
  }
  console.log('check-cron-auth=pass');
}

main().catch((err) => fail(err?.stack || String(err)));
