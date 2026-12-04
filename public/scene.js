export const levels = ['default', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'];

const guests = [
  [69, 92, '#c78bff', '#2b1730', '#ad674f'],
  [147, 92, '#ff82ae', '#4b2929', '#ecae82'],
  [41, 79, '#51d1e6', '#1d1b32', '#b37b5e'],
  [175, 79, '#f4b65b', '#a35439', '#f4ba93'],
  [20, 67, '#81a2ff', '#573521', '#784a39'],
  [196, 67, '#ff7b78', '#48292d', '#db9672'],
  [108, 61, '#e483ff', '#301a39', '#bc7659'],
];

export function drawScene(canvas, count) {
  const ctx = canvas.getContext('2d');
  const box = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  box('#101610', 0, 0, 216, 160);
  box('#19291b', 8, 8, 200, 112);
  box('#253f26', 64, 8, 88, 112);
  box('#315433', 86, 8, 44, 112);
  for (let x = 14; x < 207; x += 16) {
    box('#496241', x, 20 + (x * 7) % 70, 2, 2);
    box('#344b32', x + 3, 35 + (x * 3) % 50, 1, 1);
  }
  box('#2f4530', 0, 117, 216, 43);
  box('#476347', 0, 117, 216, 2);
  box('#384f38', 0, 131, 216, 1);
  box('#384f38', 0, 149, 216, 1);
  box('#131b14', 50, 146, 116, 5);
  box('#82b849', 90, 153, 36, 2);

  const visible = guests.slice(0, count).sort((a, b) => a[1] - b[1]);
  for (const [x, y, dress, hair, skin] of visible) {
    box(hair, x - 10, y - 25, 20, 28);
    box(hair, x - 7, y - 28, 14, 4);
    box(skin, x - 7, y - 21, 14, 14);
    box(hair, x - 7, y - 22, 8, 4);
    box('#221a24', x - 5, y - 15, 2, 2);
    box('#221a24', x + 3, y - 15, 2, 2);
    box('#bc5668', x - 2, y - 11, 4, 1);
    box('#f3d37e', x - 9, y - 13, 2, 3);
    box(skin, x - 3, y - 7, 6, 8);
    box(skin, x - 11, y + 2, 4, 19);
    box(skin, x + 7, y + 2, 4, 19);
    box(dress, x - 8, y, 16, 20);
    box(dress, x - 11, y + 19, 22, 16);
    box('#2b2332', x - 6, y + 35, 4, 4);
    box('#2b2332', x + 2, y + 35, 4, 4);
    box('#fff0c1', x + 4, y + 4, 3, 3);
  }

  // Jensen's silver hair, black glasses, and leather jacket.
  box('#0b0d0e', 84, 106, 48, 36);
  box('#272b2c', 88, 103, 40, 35);
  box('#111415', 95, 98, 26, 44);
  box('#a86852', 101, 96, 14, 12);
  box('#b2b7b0', 93, 73, 30, 25);
  box('#e0e1d3', 98, 69, 23, 8);
  box('#cdcbc1', 93, 74, 15, 6);
  box('#e7a984', 96, 80, 24, 21);
  box('#f6c3a0', 100, 79, 17, 15);
  box('#181c20', 95, 84, 26, 3);
  box('#181c20', 96, 85, 10, 7);
  box('#181c20', 110, 85, 10, 7);
  box('#97b18b', 98, 87, 5, 2);
  box('#97b18b', 112, 87, 5, 2);
  box('#823d38', 104, 96, 8, 2);
  box('#424746', 93, 105, 6, 18);
  box('#424746', 117, 105, 6, 18);
  box('#737b69', 107, 111, 2, 28);
  box('#b9f36a', 118, 120, 4, 4);
}
