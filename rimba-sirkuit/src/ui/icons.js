// Ikon kecil untuk bilah komponen, digambar di kanvas.
export function drawIcon(canvas, type, atlas, blockTile) {
  canvas.width = 68;
  canvas.height = 68;
  const g = canvas.getContext('2d');
  const ink = '#0f2e2a';
  const amber = '#f2a900';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = ink;
  g.lineWidth = 5;
  g.fillStyle = '#fff';
  const line = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const circle = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 6.29); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); };
  if (blockTile) {
    const [u0, v0, u1, v1] = blockTile;
    g.drawImage(atlas, u0 * atlas.width, (1 - v1) * atlas.height, (u1 - u0) * atlas.width, (v1 - v0) * atlas.height, 8, 8, 52, 52);
    g.strokeRect(8, 8, 52, 52);
    return;
  }
  const gate = () => {
    g.fillStyle = '#fff';
    g.beginPath();
    if (type === 'and' || type === 'nand') { g.moveTo(16, 14); g.lineTo(32, 14); g.arc(32, 34, 20, -1.571, 1.571); g.lineTo(16, 54); g.closePath(); }
    else if (type === 'not') { g.moveTo(16, 14); g.lineTo(48, 34); g.lineTo(16, 54); g.closePath(); }
    else { g.moveTo(16, 14); g.quadraticCurveTo(42, 14, 56, 34); g.quadraticCurveTo(42, 54, 16, 54); g.quadraticCurveTo(30, 34, 16, 14); g.closePath(); }
    g.fill();
    g.stroke();
    if (type === 'xor') { g.beginPath(); g.moveTo(8, 14); g.quadraticCurveTo(22, 34, 8, 54); g.stroke(); }
    if (['nand', 'nor', 'not'].includes(type)) circle(type === 'not' ? 55 : 59, 34, 5, '#fff');
  };
  switch (type) {
    case 'and': case 'or': case 'not': case 'xor': case 'nand': case 'nor': gate(); break;
    case 'wire': g.strokeStyle = amber; g.lineWidth = 10; line(6, 46, 34, 46, 34, 20, 62, 20); break;
    case 'cross': line(6, 34, 62, 34); g.strokeStyle = amber; g.lineWidth = 8; line(34, 6, 34, 20); line(34, 48, 34, 62); g.beginPath(); g.arc(34, 34, 14, 1.571, 4.712); g.stroke(); break;
    case 'source': g.fillStyle = '#4caf6a'; g.fillRect(18, 14, 32, 46); g.strokeRect(18, 14, 32, 46); g.strokeStyle = '#fff'; line(34, 26, 34, 46); line(24, 36, 44, 36); break;
    case 'lever': g.fillStyle = '#9c6b43'; g.fillRect(12, 44, 44, 14); g.strokeRect(12, 44, 44, 14); line(34, 44, 48, 18); circle(49, 16, 8, amber); break;
    case 'plate': g.fillStyle = amber; g.fillRect(10, 38, 48, 14); g.strokeRect(10, 38, 48, 14); line(34, 10, 34, 28); line(26, 22, 34, 30, 42, 22); break;
    case 'light': circle(34, 34, 12, amber); for (let a = 0; a < 6.2; a += 0.785) line(34 + Math.cos(a) * 19, 34 + Math.sin(a) * 19, 34 + Math.cos(a) * 26, 34 + Math.sin(a) * 26); break;
    case 'water': g.fillStyle = '#35a6c4'; g.beginPath(); g.moveTo(34, 8); g.bezierCurveTo(58, 36, 56, 58, 34, 60); g.bezierCurveTo(12, 58, 10, 36, 34, 8); g.fill(); g.stroke(); break;
    case 'delay': circle(34, 34, 24, '#fff'); line(34, 20, 34, 34, 46, 42); break;
    case 'clock': line(6, 46, 18, 46, 18, 20, 34, 20, 34, 46, 50, 46, 50, 20, 62, 20); break;
    case 'memory': g.fillStyle = '#fff'; g.fillRect(14, 12, 40, 44); g.strokeRect(14, 12, 40, 44); g.fillStyle = ink; g.font = '700 26px sans-serif'; g.textAlign = 'center'; g.fillText('Q', 34, 43); break;
    case 'lamp': line(34, 44, 34, 60); line(20, 60, 48, 60); circle(34, 26, 18, amber); break;
    case 'door': g.fillStyle = '#4caf6a'; g.fillRect(18, 10, 32, 50); g.strokeRect(18, 10, 32, 50); circle(42, 36, 2, ink); break;
    case 'pump': circle(34, 34, 24, '#fff'); line(34, 14, 34, 54); line(14, 34, 54, 34); circle(34, 34, 6, amber); break;
    case 'bridge': line(6, 24, 62, 24); line(6, 46, 62, 46); for (let x = 14; x < 60; x += 13) line(x, 24, x, 46); break;
    case 'conveyor': circle(16, 42, 9); circle(52, 42, 9); line(16, 33, 52, 33); line(16, 51, 52, 51); line(24, 18, 44, 18, 36, 10); line(44, 18, 36, 26); break;
    default: circle(34, 34, 20);
  }
}
