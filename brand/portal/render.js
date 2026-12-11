// node brand/portal/render.js <w> <h> <out.mp4> [preview times]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
(async () => {
  const [w, h, out, prev] = [+process.argv[2] || 1920, +process.argv[3] || 1080, process.argv[4], process.argv[5]];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto('file://' + path.join(__dirname, 'portal.html') + `?w=${w}&h=${h}`);
  await p.evaluate(() => document.fonts.load('600 40px Inter').then(() => document.fonts.load('800 40px Inter')));
  if (prev) {
    for (const t of prev.split(',')) { await p.evaluate(t => render(+t), t); await p.screenshot({ path: path.join(os.tmpdir(), `portal-${w}-${t}.png`) }); }
  } else {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-')); const FPS = 60;
    const dur = await p.evaluate(() => DUR); const N = Math.round(dur * FPS);
    for (let i = 0; i < N; i++) { await p.evaluate(t => render(t), i / FPS); await p.screenshot({ path: path.join(dir, String(i).padStart(5, '0') + '.png') }); }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%05d.png'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
    fs.rmSync(dir, { recursive: true });
  }
  await b.close();
})();
