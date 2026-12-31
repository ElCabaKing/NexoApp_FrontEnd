// Copies the rules of La Torre Oscura from the backend, which owns them.
import { cpSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const from = resolve(process.env.BACKEND_DIR ?? '../NexoApp_Backend', 'src/tower/engine');
const to = resolve('src/features/tower/engine');
for (const file of readdirSync(from).filter((name) => !name.endsWith('.spec.ts'))) {
  cpSync(join(from, file), join(to, file));
  console.log(`Copied ${file}`);
}
