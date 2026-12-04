import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { levels } from './scene.mjs';

const uri = 'ui://jensen-codex/scene.html';
const resource = {
  uri,
  name: 'Jensen Codex',
  mimeType: 'text/html;profile=mcp-app',
};
const tool = {
  name: 'show_jensen_scene',
  description: 'Open the interactive Jensen Codex card. The optional initial level changes only the illustration.',
  inputSchema: {
    type: 'object',
    properties: { level: { type: 'string', enum: levels } },
    additionalProperties: false,
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
  _meta: { ui: { resourceUri: uri }, 'openai/outputTemplate': uri,
    'openai/ui': { preferredModelDisplayMode: 'fullscreen' },
  },
};

const read = (file) => readFile(new URL(file, import.meta.url), 'utf8');
const [template, scene] = await Promise.all([read('./widget.html'), read('./scene.mjs')]);
const widget = template.replace('/* SCENE_SCRIPT */', () => scene);
const protocolVersions = ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25'];

function answer(method, params) {
  switch (method) {
    case 'initialize':
      return {
        protocolVersion: protocolVersions.includes(params.protocolVersion)
          ? params.protocolVersion : protocolVersions.at(-1),
        serverInfo: { name: 'jensen-codex', version: '1.1.0' },
        capabilities: { tools: {}, resources: {} },
      };
    case 'ping': return {};
    case 'tools/list': return { tools: [tool] };
    case 'resources/list': return { resources: [resource] };
    case 'resources/templates/list': return { resourceTemplates: [] };
    case 'resources/read':
      if (params.uri === uri) return { contents: [{ ...resource, text: widget }] };
      break;
    case 'tools/call': {
      const level = params.arguments?.level ?? 'default';
      if (params.name !== tool.name || !levels.includes(level)) break;
      return {
        content: [{ type: 'text', text: 'Открыта карточка Jensen Codex.' }],
        structuredContent: { level },
      };
    }
    default: throw { code: -32601, message: 'Method not found' };
  }
  throw { code: -32602, message: 'Invalid params' };
}

const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
const send = (message) => console.log(JSON.stringify({ jsonrpc: '2.0', ...message }));
for await (const line of input) {
  let request;
  try { request = JSON.parse(line); } catch {
    send({ id: null, error: { code: -32700, message: 'Parse error' } });
    continue;
  }
  if (!request || !Object.hasOwn(request, 'id')) continue;
  const { id, method, params = {} } = request;
  try { send({ id, result: answer(method, params ?? {}) }); } catch (error) {
    send({ id, error: { code: error.code ?? -32603, message: error.message } });
  }
}
