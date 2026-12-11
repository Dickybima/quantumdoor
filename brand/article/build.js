// Renders the images for the X article: node brand/article/build.js
const { chromium } = require('playwright');
const path = require('path');
const root = path.resolve(__dirname, '../..');
globalThis.window = globalThis;
require(path.join(root, 'data/chains.js'));
require(path.join(root, 'data/btc-exposure.js'));
const S = require(path.join(root, 'js/score.js'));
const BTC = window.QD_BTC;
const logo = id => 'file://' + path.join(root, 'assets/logos', id + '.png');
const GC = { Ready: '#5bb98c', Preparing: '#c9a24a', Exposed: '#c98048', Vulnerable: '#d0625b' };
const KP = 'M-8.5,0.1 A20,20 0 1 1 8.5,0.1 L15,30 Q15.4,32 13.4,32 L-13.4,32 Q-15.4,32 -15,30 Z';
const plate = (size) => `<svg width="${size}" height="${size}" viewBox="-150 -150 300 300"><defs>
  <radialGradient id="pl" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#e4e4e7"/><stop offset="1" stop-color="#c4c4c9"/></radialGradient>
  <radialGradient id="pg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
  <circle r="150" fill="url(#pg)"/><circle r="100" fill="url(#pl)"/><circle r="88" fill="none" stroke="#0b0b0c" stroke-opacity=".12" stroke-width="4"/>
  <path transform="translate(0,4) scale(1.35)" d="${KP}" fill="#0b0b0c"/></svg>`;
const icon = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#ededed"/><path transform="translate(20,20.9) scale(0.3)" d="${KP}" fill="#0b0b0c"/></svg>`;
const CSS = `*{margin:0;box-sizing:border-box}body{background:#0b0b0c;color:#ededed;font-family:Inter,sans-serif}
.art{position:relative;overflow:hidden;background:#0b0b0c;padding:80px 90px}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.07) 1.5px,transparent 1.5px);background-size:30px 30px;-webkit-mask-image:radial-gradient(ellipse at 70% 40%,#000,transparent 75%)}
.rel{position:relative}.mono{font-family:"JetBrains Mono","DejaVu Sans Mono",monospace}.muted{color:#8a8a90}
.serif{font-family:Georgia,"DejaVu Serif",serif;font-style:italic;font-weight:400}
.kicker{font-size:22px;letter-spacing:3px;text-transform:uppercase;color:#8a8a90;font-weight:600}
h1{font-size:64px;font-weight:700;letter-spacing:-2px;line-height:1.08;margin-top:14px}
.foot{position:absolute;left:90px;right:90px;bottom:44px;display:flex;justify-content:space-between;align-items:center;font-size:20px;color:#6b6b72}
.foot .b{display:flex;align-items:center;gap:10px;color:#a1a1aa;font-weight:600}
.panel{background:#121214;border:1.5px solid #27272a;border-radius:20px}`;
const foot = (src) => `<div class="foot"><div class="b">${icon(28)}<span>Qeyhole</span></div><div>${src || 'qeyhole.xyz'}</div></div>`;

const images = [];

// Cover 2000x800 (5:2)
images.push(['00-cover.png', 2000, 800, `<div class="art" style="width:2000px;height:800px;padding:0"><div class="dots"></div>
  <div class="rel" style="position:absolute;left:130px;top:50%;transform:translateY(-50%)">
    <div class="kicker">Qeyhole · Research</div>
    <h1 style="font-size:96px;letter-spacing:-3.5px;margin-top:24px">What happens to<br>your crypto on <span class="serif">Q-Day</span>?</h1>
    <div class="muted" style="font-size:32px;margin-top:30px">Quantum readiness across 25 blockchains</div>
  </div>
  <div style="position:absolute;right:120px;top:50%;transform:translateY(-50%)">${plate(560)}</div></div>`]);

// 01 How the attack works
const steps = [
  ['01', 'You send a transaction', 'Your wallet signs it. The signature reveals your public key.'],
  ['02', 'Public key goes on-chain', 'It stays there forever, readable by anyone.'],
  ['03', "Shor's algorithm runs", 'A large quantum computer solves ECDSA / Ed25519.'],
  ['04', 'Private key recovered', 'The attacker signs as you and moves the funds.'],
];
images.push(['01-how-the-attack-works.png', 1600, 900, `<div class="art" style="width:1600px;height:900px"><div class="dots"></div><div class="rel">
  <div class="kicker">The threat</div><h1>How a quantum computer steals a wallet</h1>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:22px;margin-top:70px">
  ${steps.map(([n,t,d],i)=>`<div class="panel" style="padding:34px 30px;height:330px;position:relative;${i===3?'border-color:#5a2f2c;background:#1a1112':''}">
    <div class="mono" style="font-size:22px;color:${i===3?'#d0625b':'#6b6b72'}">${n}</div>
    <div style="font-size:31px;font-weight:700;letter-spacing:-.6px;margin-top:22px;line-height:1.15">${t}</div>
    <div class="muted" style="font-size:22px;margin-top:16px;line-height:1.45">${d}</div>
    ${i<3?'<div style="position:absolute;right:-19px;top:50%;width:16px;height:16px;border-top:3px solid #4a4a50;border-right:3px solid #4a4a50;transform:translateY(-50%) rotate(45deg)"></div>':''}
  </div>`).join('')}</div></div>${foot()}</div>`]);

// 02 BTC exposure
const maxPct = 25;
images.push(['02-bitcoin-exposure.png', 1600, 900, `<div class="art" style="width:1600px;height:900px"><div class="dots"></div><div class="rel" style="display:grid;grid-template-columns:600px 1fr;gap:70px;align-items:center;height:700px">
  <div><div class="kicker">Bitcoin today</div>
    <div style="font-size:250px;font-weight:800;letter-spacing:-10px;line-height:1;margin-top:20px">${BTC.pct}%</div>
    <div style="font-size:36px;font-weight:600;line-height:1.25;margin-top:20px;letter-spacing:-.5px">of all bitcoin sits at addresses whose public key is <span class="serif">already exposed</span>.</div>
    <div class="muted" style="font-size:26px;margin-top:22px">≈ $${(BTC.usd/1e9).toFixed(0)}B at today's prices</div></div>
  <div class="panel" style="padding:44px 46px"><div style="font-size:28px;font-weight:700">Where the exposure comes from</div>
    ${BTC.breakdown.map(b=>`<div style="margin-top:36px"><div style="display:flex;justify-content:space-between;font-size:25px"><span>${b.type}</span><span class="mono">${b.pct<0.1?'&lt;0.1':b.pct}%</span></div>
      <div style="height:14px;background:#1f1f23;border-radius:8px;margin-top:12px"><div style="height:14px;border-radius:8px;background:#d4d4d8;width:${Math.max(1,b.pct/maxPct*100)}%"></div></div>
      <div class="muted" style="font-size:19px;margin-top:10px">${b.note}</div></div>`).join('')}
  </div></div>${foot('Data: DefiLlama Quantum Readiness, ' + BTC.asOf)}</div>`]);

// 03 Scoreboard
const rows = S.scanAll ? S.scanAll(window.QD_CHAINS) : window.QD_CHAINS.map(c => ({ chain: c, ...S.scoreChain(c) }));
const list = window.QD_CHAINS.map(c => { const r = S.scoreChain(c); return { c, s: r.total ?? r.score, g: r.grade }; }).sort((a, b) => b.s - a.s);
const half = Math.ceil(list.length / 2);
const row = ({ c, s, g }, i) => `<div style="display:grid;grid-template-columns:40px 44px 230px 1fr 60px;align-items:center;gap:14px;height:52px">
  <span class="mono muted" style="font-size:19px">${i + 1}</span>
  ${['abelian'].includes(c.id) ? `<span style="width:40px;height:40px;border-radius:50%;background:#2a2a2e;display:grid;place-items:center;font-size:13px;font-weight:700">ABE</span>` : `<img src="${logo(c.id)}" style="width:40px;height:40px;border-radius:50%">`}
  <span style="font-size:24px;font-weight:600;white-space:nowrap">${c.name}</span>
  <div style="height:12px;background:#1f1f23;border-radius:6px"><div style="height:12px;border-radius:6px;width:${Math.max(2, s)}%;background:${GC[g]}"></div></div>
  <span class="mono" style="font-size:24px;text-align:right">${s}</span></div>`;
const avg = (list.reduce((a, r) => a + r.s, 0) / list.length).toFixed(0);
const counts = Object.keys(GC).map(g => [g, list.filter(r => r.g === g).length]);
images.push(['03-readiness-scoreboard.png', 1600, 1040, `<div class="art" style="width:1600px;height:1040px"><div class="dots"></div><div class="rel">
  <div style="display:flex;justify-content:space-between;align-items:flex-end"><div><div class="kicker">Quantum readiness score</div><h1>25 chains, ranked</h1></div>
  <div style="display:flex;gap:26px;font-size:22px">${counts.map(([g, n]) => `<span style="display:flex;align-items:center;gap:9px"><i style="width:14px;height:14px;border-radius:50%;background:${GC[g]};display:block"></i>${g} <b class="mono">${n}</b></span>`).join('')}<span class="muted">Average <b class="mono" style="color:#ededed">${avg}</b>/100</span></div></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:70px;margin-top:50px">
    <div>${list.slice(0, half).map((r, i) => row(r, i)).join('')}</div>
    <div>${list.slice(half).map((r, i) => row(r, i + half)).join('')}</div></div></div>${foot('Score = key exposure 30 + post-quantum stage 30 + usable today 25 + key rotation 15')}</div>`]);

// 04 Token scan
images.push(['04-token-scan.png', 1600, 1060, `<div class="art" style="width:1600px;height:1060px"><div class="dots"></div><div class="rel">
  <div class="kicker">Token scan</div><h1>Paste a CA. See the risk, classical and quantum.</h1>
  <div style="display:flex;gap:12px;margin-top:22px">${[['base','Base'],['solana','Solana'],['bnb','BSC'],['robinhood','Robinhood Chain'],['elysium','Elysium']].map(([id,n])=>`<span style="display:flex;align-items:center;gap:9px;font-size:21px;border:1.5px solid #3a3a40;border-radius:999px;padding:7px 18px 7px 9px;color:#d4d4d8"><img src="${logo(id)}" style="width:28px;height:28px;border-radius:50%">${n}</span>`).join('')}</div>
  <div style="margin-top:36px;border:2px solid #2a2a2e;border-radius:18px;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.6)">
    <div style="height:46px;background:#141416;border-bottom:1px solid #26262a;display:flex;align-items:center;gap:9px;padding:0 18px"><i style="width:12px;height:12px;border-radius:50%;background:#3a3a40;display:block"></i><i style="width:12px;height:12px;border-radius:50%;background:#3a3a40;display:block"></i><i style="width:12px;height:12px;border-radius:50%;background:#3a3a40;display:block"></i><span class="mono" style="margin-left:18px;font-size:16px;color:#a1a1aa">qeyhole.xyz/scan</span></div>
    <div style="height:640px;overflow:hidden"><img src="file://${path.join(__dirname, 'src/scan.png')}" style="width:100%;margin-top:-104px"></div></div></div></div>`]);

// 05 Scoring method
const parts = [['Key exposure', 30, 'Is the public key hidden until the first spend, or always visible?'], ['Post-quantum stage', 30, 'None → research → proposal → testnet → mainnet.'], ['Usable today', 25, 'Can a user actually hold funds under a PQ scheme right now?'], ['Key rotation', 15, 'Can you move to a new key without moving your funds?']];
images.push(['05-how-we-score.png', 1600, 900, `<div class="art" style="width:1600px;height:900px"><div class="dots"></div><div class="rel">
  <div class="kicker">Methodology</div><h1>How the score works</h1>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:56px">${parts.map(([t, m, d]) => `<div class="panel" style="padding:34px 36px">
    <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:32px;font-weight:700">${t}</span><span class="mono" style="font-size:30px">${m}<span class="muted" style="font-size:22px"> pts</span></span></div>
    <div style="height:10px;background:#1f1f23;border-radius:6px;margin-top:18px"><div style="height:10px;border-radius:6px;background:#d4d4d8;width:${m / 30 * 100}%"></div></div>
    <div class="muted" style="font-size:22px;margin-top:16px">${d}</div></div>`).join('')}</div>
  <div style="display:flex;gap:30px;margin-top:40px;font-size:23px">${[['Ready', '80+'], ['Preparing', '50–79'], ['Exposed', '25–49'], ['Vulnerable', '&lt;25']].map(([g, r]) => `<span style="display:flex;align-items:center;gap:10px"><i style="width:14px;height:14px;border-radius:50%;background:${GC[g]};display:block"></i>${g} <span class="mono muted">${r}</span></span>`).join('')}</div>
  </div>${foot()}</div>`]);

// 06 MCP
images.push(['06-mcp.png', 1600, 900, `<div class="art" style="width:1600px;height:900px"><div class="dots"></div><div class="rel">
  <div class="kicker">For AI agents</div><h1>Ask Claude if a token is quantum-safe</h1>
  <div class="muted" style="font-size:26px;margin-top:16px">Qeyhole ships an MCP server with 5 tools: scan_all_networks, get_network_score, list_networks, scan_token, get_btc_exposure.</div>
  <div style="margin-top:50px;border:2px solid #2a2a2e;border-radius:18px;background:#111113;overflow:hidden">
    <div style="height:46px;background:#18181b;border-bottom:1px solid #26262a;display:flex;align-items:center;gap:9px;padding:0 18px"><i style="width:12px;height:12px;border-radius:50%;background:#3a3a40;display:block"></i><i style="width:12px;height:12px;border-radius:50%;background:#3a3a40;display:block"></i><i style="width:12px;height:12px;border-radius:50%;background:#3a3a40;display:block"></i></div>
    <pre class="mono" style="font-size:25px;line-height:1.75;padding:34px 40px;white-space:pre-wrap"><span class="muted">$</span> claude mcp add --transport http qeyhole https://www.qeyhole.xyz/api/mcp
<span class="muted">✓ qeyhole connected · 5 tools</span>

<span class="muted">&gt;</span> Is USDT on BSC quantum-safe?
<span style="color:#c98048">●</span> Network readiness 35/100 (Exposed). The owner wallet has already sent
  2,196 transactions, so its public key is on-chain.</pre></div></div>${foot()}</div>`]);

(async () => {
  const b = await chromium.launch();
  for (const [name, w, h, body] of images) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const tmp = path.join(require('os').tmpdir(), 'qeyhole-' + name + '.html');
    require('fs').writeFileSync(tmp, `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`);
    await p.goto('file://' + tmp, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(__dirname, name), clip: { x: 0, y: 0, width: w, height: h } });
    await p.close(); console.log(name);
  }
  await b.close();
})();
