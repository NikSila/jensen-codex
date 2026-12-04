import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { spawn } from 'node:child_process';
import { constants } from 'node:os';
import { WebSocket, WebSocketServer } from 'ws';
import * as pty from 'node-pty';

const token = randomBytes(24).toString('hex');
const assets = new Map([
  ['/', ['public/index.html', 'text/html']],
  ['/style.css', ['public/style.css', 'text/css']],
  ['/main.js', ['public/main.js', 'text/javascript']],
  ['/scene.js', ['desktop/scene.mjs', 'text/javascript']],
  ['/xterm.css', ['node_modules/@xterm/xterm/css/xterm.css', 'text/css']],
  ['/xterm.js', ['node_modules/@xterm/xterm/lib/xterm.js', 'text/javascript']],
  ['/fit.js', ['node_modules/@xterm/addon-fit/lib/addon-fit.js', 'text/javascript']],
]);

const server = http.createServer((request, response) => {
  const asset = assets.get(request.url);
  if (!asset || request.headers.host !== new URL(origin).host || request.method !== 'GET') {
    response.writeHead(404).end();
    return;
  }
  response.setHeader('Content-Security-Policy',
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; font-src 'self'");
  response.setHeader('X-Content-Type-Options', 'nosniff');
  const [file, type] = asset;
  const stream = createReadStream(new URL(file, import.meta.url));
  stream.on('open', () => {
    response.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
    stream.pipe(response);
  });
  stream.on('error', () => response.writeHead(500).end());
});

const sockets = new WebSocketServer({ noServer: true, maxPayload: 2 * 1024 * 1024 });
let origin;
let client;
let terminal;

server.on('upgrade', (request, socket, head) => {
  if (client || request.headers.origin !== origin ||
      request.headers.host !== new URL(origin).host || request.url !== '/terminal/' + token) {
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    return;
  }
  sockets.handleUpgrade(request, socket, head, connect);
});

function connect(ws) {
  client = ws;
  ws.on('error', () => ws.terminate());
  ws.on('close', () => {
    terminal?.kill('SIGKILL');
    terminal = undefined;
    client = undefined;
  });
  const send = (payload) => {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(payload));
  };

  ws.on('message', (raw) => {
    let message;
    try { message = JSON.parse(raw.toString()); } catch { return; }
    if (typeof message?.input === 'string') {
      terminal?.write(message.input);
      return;
    }
    const { cols, rows } = message ?? {};
    if (!Number.isInteger(cols) || cols < 2 || cols > 1000 ||
        !Number.isInteger(rows) || rows < 2 || rows > 500) return;
    if (terminal) {
      terminal.resize(cols, rows);
      return;
    }

    try {
      terminal = pty.spawn(process.env.JENSEN_CODEX_BIN || 'codex',
        ['-c', 'tui.terminal_title=["reasoning"]', ...process.argv.slice(2)], {
          name: 'xterm-256color', cols, rows, cwd: process.cwd(), env: process.env,
        });
    } catch (error) {
      send({ error: error.message });
      ws.close();
      return;
    }
    const session = terminal;
    session.onData((output) => send({ output }));
    session.onExit(({ exitCode, signal }) => {
      if (terminal === session) terminal = undefined;
      send({ exitCode, signal });
      ws.close();
    });
  });
}

server.listen(0, '127.0.0.1', () => {
  origin = 'http://127.0.0.1:' + server.address().port;
  const url = origin + '/#' + token;
  console.log('Jensen Codex → ' + url);
  if (process.platform === 'darwin' && !process.env.JENSEN_NO_OPEN) {
    spawn('open', [url], { stdio: 'ignore' }).on('error', () => {});
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    terminal?.kill('SIGKILL');
    client?.terminate();
    server.close();
    process.exitCode = 128 + constants.signals[signal];
  });
}
