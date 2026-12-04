import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { readModel } from './model-state.mjs';

const uri = 'ui://jensen-codex/scene.html';
const resource = {
  uri,
  name: 'Jensen Codex',
  mimeType: 'text/html;profile=mcp-app',
};
const tool = {
  name: 'show_jensen_scene',
  description: 'Open the Jensen Codex scene, which follows the model and reasoning level used for the latest local turn.',
  inputSchema: {
    type: 'object',
    properties: {},
    additionalProperties: false,
  },
  annotations: { readOnlyHint: true, openWorldHint: false },
  _meta: { ui: { resourceUri: uri }, 'openai/outputTemplate': uri,
    'openai/ui': { preferredModelDisplayMode: 'fullscreen' },
  },
};

const statusTool = {
  name: 'read_jensen_model',
  description: 'Read the most recent model and reasoning level from local Codex session metadata.',
  inputSchema: { type: 'object', additionalProperties: false },
  annotations: { readOnlyHint: true, openWorldHint: false },
  _meta: { ui: { resourceUri: uri, visibility: ['app'] } },
};

const read = (file) => readFile(new URL(file, import.meta.url), 'utf8');
const [template, scene] = await Promise.all([read('./widget.html'), read('./scene.mjs')]);
const widget = template.replace('/* SCENE_SCRIPT */', () => scene);
const protocolVersions = ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25'];

async function answer(method, params) {
  switch (method) {
    case 'initialize':
      return {
        protocolVersion: protocolVersions.includes(params.protocolVersion)
          ? params.protocolVersion : protocolVersions.at(-1),
        serverInfo: { name: 'jensen-codex', version: '1.3.0' },
        capabilities: { tools: {}, resources: {} },
      };
    case 'ping': return {};
    case 'tools/list': return { tools: [tool, statusTool] };
    case 'resources/list': return { resources: [resource] };
    case 'resources/templates/list': return { resourceTemplates: [] };
    case 'resources/read':
      if (params.uri === uri) return { contents: [{ ...resource, text: widget }] };
      break;
    case 'tools/call': {
      if (params.name !== tool.name && params.name !== statusTool.name) break;
      return {
        content: [{ type: 'text', text: 'Jensen Codex' }],
        structuredContent: await readModel(),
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
  try { send({ id, result: await answer(method, params ?? {}) }); } catch (error) {
    send({ id, error: { code: error.code ?? -32603, message: error.message } });
  }
}
