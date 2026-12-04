import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const dataDir = process.env.PLUGIN_DATA;
const stateFile = dataDir && join(dataDir, 'model.json');

export async function saveModel(model) {
  if (!stateFile || typeof model !== 'string' || !model || model.length > 200) return;
  await mkdir(dataDir, { recursive: true, mode: 0o700 });
  const tempFile = join(dataDir, randomUUID() + '.tmp');
  await writeFile(tempFile, JSON.stringify({ model }), { mode: 0o600 });
  await rename(tempFile, stateFile);
}

export async function readModel() {
  if (!stateFile) return {};
  try {
    const { model } = JSON.parse(await readFile(stateFile, 'utf8'));
    if (typeof model !== 'string') return {};
    const family = model.toLowerCase();
    // Cast sizes distinguish model families and are decorative.
    const count = family.includes('astra') ? 7 : family.includes('sol') ? 5 :
      family.includes('terra') ? 3 : family.includes('luna') ? 1 : 2;
    return { model, count };
  } catch (error) {
    if (error.code !== 'ENOENT') console.error('Jensen Codex: model state unavailable');
    return {};
  }
}
