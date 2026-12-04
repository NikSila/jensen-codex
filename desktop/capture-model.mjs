import { saveModel } from './model-state.mjs';

try {
  let payload = '';
  for await (const chunk of process.stdin.setEncoding('utf8')) payload += chunk;
  await saveModel(JSON.parse(payload).model);
} catch {
  // A decorative panel must never prevent submitting a prompt.
  console.error('Jensen Codex: could not record the selected model');
}
