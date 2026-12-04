import { drawScene, levels } from './scene.js';

const canvas = document.querySelector('#scene');
const effort = document.querySelector('#effort');
const meter = document.querySelector('#meter');
const status = document.querySelector('#status');
const container = document.querySelector('#terminal');
const segments = levels.slice(1).map(() => meter.appendChild(document.createElement('i')));
const labels = new Map([['default', 'Default'], ['minimal', 'Minimal'], ['low', 'Low'],
  ['medium', 'Medium'], ['high', 'High'], ['xhigh', 'Extra high'], ['max', 'Max'], ['ultra', 'Ultra']]);

function render(level) {
  const count = Math.max(0, levels.indexOf(level));
  drawScene(canvas, count);
  effort.textContent = labels.get(level) ?? '—';
  canvas.setAttribute('aria-label', 'Дженсен Хуанг. Женщин на сцене: ' + count);
  segments.forEach((segment, index) => segment.classList.toggle('lit', index < count));
}

render('');
const token = location.hash.slice(1);
if (/^[a-f0-9]{48}$/.test(token)) startTerminal();
else status.textContent = 'Откройте ссылку из команды запуска.';

function startTerminal() {
  const terminal = new window.Terminal({
    fontFamily: 'ui-monospace, Menlo, monospace',
    fontSize: 13,
    theme: { background: '#101210', foreground: '#e5ecd9', cursor: '#b9f36a' },
  });
  const fit = new window.FitAddon.FitAddon();
  terminal.loadAddon(fit);
  terminal.open(container);
  terminal.parser.registerOscHandler(0, (title) => {
    const level = title.trim().toLowerCase();
    if (labels.has(level)) render(level);
    return true;
  });
  const socketUrl = new URL('/terminal/' + token, location.href);
  socketUrl.protocol = 'ws:';
  const socket = new WebSocket(socketUrl);
  const send = (payload) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
  };
  function resize() {
    fit.fit();
    send({ cols: terminal.cols, rows: terminal.rows });
  }
  socket.onopen = () => {
    status.textContent = '';
    resize();
    terminal.focus();
  };
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.output) terminal.write(message.output);
    if (message.error) status.textContent = message.error;
    if (Number.isInteger(message.exitCode)) {
      status.textContent = 'Codex завершён · код ' + message.exitCode;
    }
  };
  socket.onclose = () => {
    status.textContent ||= 'Соединение закрыто. Обновите страницу для новой сессии.';
  };
  terminal.onData((input) => send({ input }));
  terminal.onBinary((input) => send({ input }));
  new ResizeObserver(resize).observe(container);
}
