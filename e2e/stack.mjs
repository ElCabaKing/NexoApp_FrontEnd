// Starts Postgres, the real backend and the static server, and stops them again.
import { execFileSync, spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { serve } from './server.mjs';

const BACKEND = resolve(process.env.BACKEND_DIR ?? '../NexoApp_Backend');
const CONTAINER = 'nexoapp-test-db';
// Its own database: it is dropped and recreated on every run.
const DATABASE = 'nexoapp_e2e_web';
const API_PORT = 3100;
const WEB_PORT = 5180;

export const ORIGIN = `http://localhost:${WEB_PORT}`;
export const ADMIN = { email: 'admin@example.test', password: 'e2e-admin-password' };

const run = (command, args, options = {}) =>
  execFileSync(command, args, { cwd: BACKEND, stdio: 'pipe', encoding: 'utf8', ...options });

export async function startStack() {
  const wasRunning = run('docker', ['ps', '-q', '-f', `name=^${CONTAINER}$`]).trim() !== '';
  run('docker', ['compose', 'up', '-d', '--wait']);
  const psql = (sql) =>
    run('docker', ['exec', CONTAINER, 'psql', '-U', 'nexoapp', '-d', 'postgres', '-c', sql]);
  psql(`DROP DATABASE IF EXISTS ${DATABASE} WITH (FORCE)`);
  psql(`CREATE DATABASE ${DATABASE}`);

  const env = {
    ...process.env,
    NODE_ENV: 'development',
    PORT: String(API_PORT),
    DATABASE_URL: `postgresql://nexoapp:nexoapp@localhost:55432/${DATABASE}`,
    JWT_SECRET: 'e2e-only-secret-that-protects-nothing-0123456789',
    FRONTEND_URL: ORIGIN,
    APP_NAME: 'NexoApp',
    EMAIL_PROVIDER: 'log',
    ADMIN_EMAIL: ADMIN.email,
    ADMIN_PASSWORD: ADMIN.password,
    NO_COLOR: '1',
    TRUST_PROXY_HOPS: '1',
  };
  run(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], { env });

  const backend = spawn(process.execPath, ['dist/main.js'], { cwd: BACKEND, env });
  const stack = {
    log: '',
    faults: {},
    /** Prepares states that would take days of play. */
    sql: (query) =>
      run('docker', ['exec', CONTAINER, 'psql', '-U', 'nexoapp', '-d', DATABASE, '-c', query]),
  };
  const collect = (chunk) => (stack.log += chunk);
  backend.stdout.on('data', collect);
  backend.stderr.on('data', collect);

  let web;
  stack.stop = async () => {
    backend.kill();
    web?.closeAllConnections();
    web?.close();
    if (!wasRunning) run('docker', ['compose', 'down']);
  };

  try {
    for (let attempt = 0; ; attempt++) {
      const ok = await fetch(`http://localhost:${API_PORT}/api/health`).then(
        (response) => response.ok,
        () => false,
      );
      if (ok) break;
      if (attempt > 100) throw new Error(`Backend did not start:\n${stack.log}`);
      await new Promise((done) => setTimeout(done, 200));
    }
    web = await serve({ port: WEB_PORT, apiPort: API_PORT, faults: stack.faults });
  } catch (error) {
    await stack.stop();
    throw error;
  }
  return stack;
}
