#!/usr/bin/env node
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, openSync, rmSync, existsSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const dir = '.claude/skills/verify-deepbreathing-mobile';
const run = `${dir}/run`;
const stateFile = `${run}/metro.json`;
const port = Number(process.env.DBE_MOBILE_METRO_PORT || 8081);
const command = process.argv[2];

const state = () => JSON.parse(readFileSync(stateFile, 'utf8'));
const identity = (pid) => {
  try {
    return execFileSync('ps', ['-p', String(pid), '-o', 'lstart=', '-o', 'command='], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
};
const owned = (s) => identity(s.pid) === s.identity && s.identity.includes('expo');

async function health() {
  const s = state();
  if (!owned(s)) throw Error('Recorded Metro server is no longer the process started by this skill');
  const response = await fetch(`http://127.0.0.1:${s.port}/status`, { signal: AbortSignal.timeout(10000) });
  const body = (await response.text()).trim();
  if (!response.ok || !body.includes('packager-status:running')) {
    throw Error(`Unexpected Metro status: HTTP ${response.status} (${body})`);
  }
  console.log(`healthy: pid ${s.pid}, port ${s.port}, ${body}`);
}

if (command === 'launch') {
  mkdirSync(run, { recursive: true });
  if (existsSync(stateFile)) throw Error('Run cleanup before launching again');
  const probe = await import('node:net');
  await new Promise((resolve, reject) => {
    const server = probe.createServer();
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => server.close(resolve));
  });
  const log = openSync(`${run}/metro.log`, 'a');
  const child = spawn(
    'pnpm',
    ['--dir', 'apps/mobile', 'exec', 'expo', 'start', '--localhost', '--port', String(port)],
    {
      cwd: process.cwd(),
      detached: true,
      stdio: ['ignore', log, log],
      env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1' },
    }
  );
  child.unref();
  await delay(500);
  const id = identity(child.pid);
  if (!id.includes('expo')) throw Error(`Metro failed to start; see ${run}/metro.log`);
  writeFileSync(stateFile, JSON.stringify({ pid: child.pid, port, identity: id }));
  console.log(`launched: pid ${child.pid}, port ${port}`);
  for (let i = 0; i < 60; i++) {
    try {
      await health();
      process.exit(0);
    } catch {
      await delay(1000);
    }
  }
  throw Error(`Metro did not become healthy; run cleanup and inspect ${run}/metro.log`);
} else if (command === 'health') {
  await health();
} else if (command === 'cleanup') {
  if (existsSync(stateFile)) {
    const s = state();
    if (owned(s)) {
      process.kill(-s.pid, 'SIGTERM');
      for (let i = 0; i < 50 && identity(s.pid); i++) await delay(100);
      if (identity(s.pid)) throw Error(`Metro ${s.pid} did not exit`);
      console.log(`stopped: pid ${s.pid}`);
    } else if (identity(s.pid)) {
      throw Error(`PID ${s.pid} changed; refusing cleanup`);
    } else {
      console.log(`metro already stopped: pid ${s.pid}`);
    }
    rmSync(stateFile);
  } else {
    console.log('no recorded metro server');
  }
} else {
  throw Error('Use launch, health, or cleanup');
}
