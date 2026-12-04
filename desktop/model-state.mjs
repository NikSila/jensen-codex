import { open, readdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { levels } from './scene.mjs';

const codexHome = process.env.CODEX_HOME || join(homedir(), '.codex');
const sessionsRoot = join(codexHome, 'sessions');
const run = promisify(execFile);

// This is Desktop's local history of model-picker selections. Its storage
// format is internal, so fall back to completed turn metadata if unavailable.
async function readDesktopSelection() {
  const database = join(codexHome, '.codex-global-state.sqlite');
  const query = `SELECT json_extract(value, '$[0].model') AS model,
      json_extract(value, '$[0].reasoningEffort') AS effort
    FROM settings
    WHERE key = 'composer-recent-model-configurations-v1'
      AND scope LIKE 'electron-owner-atoms:%'
      AND json_valid(value)`;
  try {
    const { stdout } = await run('sqlite3', ['-readonly', '-json', database, query], {
      timeout: 1000, maxBuffer: 16384, windowsHide: true,
    });
    const selections = stdout ? JSON.parse(stdout) : [];
    if (selections.length !== 1) return;
    const [{ model, effort }] = selections;
    if (typeof model !== 'string' || !model || model.length > 200) return;
    return { model, effort: levels.includes(effort) ? effort : 'default' };
  } catch {
    return undefined;
  }
}
const tailLimit = 1024 * 1024;
const contextRecord = /^\{[^\n]*?"type"\s*:\s*"turn_context"\s*,\s*"payload"\s*:/;

async function entries(dir) {
  try {
    return await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function recentFiles() {
  const dates = Array.from({ length: 7 }, (_, offset) => {
    const day = new Date();
    day.setDate(day.getDate() - offset);
    return join(sessionsRoot, String(day.getFullYear()),
      String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0'));
  });
  const files = (await Promise.all(dates.map(async (dir) => {
    const listing = await entries(dir);
    return Promise.all(listing.filter((entry) => entry.isFile() &&
      /^rollout-.*\.jsonl$/.test(entry.name)).map(async (entry) => {
      const file = join(dir, entry.name);
      const info = await stat(file).catch((error) => {
        if (error.code !== 'ENOENT') throw error;
      });
      return info && { file, modified: info.mtimeMs };
    }));
  }))).flat().filter(Boolean);
  return files.sort((a, b) => b.modified - a.modified).slice(0, 12);
}

async function lastContext(file) {
  const handle = await open(file, 'r').catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (!handle) return;
  try {
    const { size } = await handle.stat();
    const length = Math.min(tailLimit, size);
    const start = size - length;
    const buffer = Buffer.alloc(length);
    const { bytesRead } = await handle.read(buffer, 0, length, start);
    const lines = buffer.subarray(0, bytesRead).toString('utf8').split('\n');
    if (start) lines.shift();
    for (let index = lines.length - 1; index >= 0; index--) {
      const line = lines[index];
      if (!contextRecord.test(line)) continue;
      try {
        const { type, timestamp, payload } = JSON.parse(line);
        const time = Date.parse(timestamp);
        if (type !== 'turn_context' || !Number.isFinite(time) ||
            typeof payload?.model !== 'string' || payload.model.length > 200) continue;
        const effort = payload.effort ?? payload.reasoning_effort;
        return { time, model: payload.model, effort: levels.includes(effort) ? effort : 'default' };
      } catch {
        // The last record can be incomplete while Codex is appending it.
      }
    }
  } finally {
    await handle.close();
  }
}

export async function readModel() {
  try {
    const selection = await readDesktopSelection();
    if (selection) return { ...selection, count: levels.indexOf(selection.effort) };
    const files = await recentFiles();
    const contexts = await Promise.all(files.map(({ file }) => lastContext(file)));
    const latest = contexts.reduce((best, context) =>
      context && (!best || context.time > best.time) ? context : best, undefined);
    if (!latest) return {};
    return { model: latest.model, effort: latest.effort, count: levels.indexOf(latest.effort) };
  } catch {
    console.error('Jensen Codex: local session metadata unavailable');
    return {};
  }
}
