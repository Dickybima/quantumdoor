// Renders the 10 post images: node brand/posts/build.js
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const root = path.resolve(__dirname, '../..');
globalThis.window = globalThis;
require(path.join(root, 'data/chains.js')); require(path.join(root, 'data/btc-exposure.js'));
const S = require(path.join(root, 'js/score.js'));
const C = id => window.QD_CHAINS.find(c => c.id === id);
const logo = id => 'file://' + path.join(root, 'assets/logos', id + '.png');
const GC = { Ready: '#5bb98c', Preparing: '#c9a24a', Exposed: '#c98048', Vulnerable: '#d0625b' };
const KP = 'M-8.5,0.1 A20,20 0 1 1 8.5,0.1 L15,30 Q15.4,32 13.4,32 L-13.4,32 Q-15.4,32 -15,30 Z';
const plate = (size) => `<svg width="${size}" height="${size}" viewBox="-150 -150 300 300"><defs>
  <radialGradient id="pl" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#e4e4e7"/><stop offset="1" stop-color="#c4c4c9"/></radialGradient>
  <radialGradient id="pg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
  <circle r="150" fill="url(#pg)"/><circle r="100" fill="url(#pl)"/><circle r="88" fill="none" stroke="#0b0b0c" stroke-opacity=".12" stroke-width="4"/>
  <path transform="translate(0,4) scale(1.35)" d="${KP}" fill="#0b0b0c"/></svg>`;
const lightHole = (size) => `<svg width="${size}" height="${size}" viewBox="-60 -60 120 120"><defs><filter id="b"><feGaussianBlur stdDeviation="6"/></filter></defs>
  <path transform="translate(0,4) scale(1.3)" d="${KP}" fill="#fff" filter="url(#b)" opacity=".8"/><path transform="translate(0,4) scale(1.3)" d="${KP}" fill="#fff"/></svg>`;
const icon = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#ededed"/><path transform="translate(20,20.9) scale(0.3)" d="${KP}" fill="#0b0b0c"/></svg>`;
const CSS = `*{margin:0;box-sizing:border-box}body{background:#0b0b0c;color:#ededed;font-family:Inter,sans-serif}
.art{position:relative;overflow:hidden;background:#0b0b0c;padding:84px 96px;width:1600px;height:900px}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.07) 1.5px,transparent 1.5px);background-size:30px 30px;-webkit-mask-image:radial-gradient(ellipse at 70% 40%,#000,transparent 75%)}
.rel{position:relative}.mono{font-family:"JetBrains Mono","DejaVu Sans Mono",monospace}.muted{color:#8a8a90}
.serif{font-family:Georgia,"DejaVu Serif",serif;font-style:italic;font-weight:400}
.kicker{font-size:22px;letter-spacing:3px;text-transform:uppercase;color:#8a8a90;font-weight:600}
h1{font-size:68px;font-weight:700;letter-spacing:-2.2px;line-height:1.06;margin-top:16px}
.foot{position:absolute;left:96px;right:96px;bottom:46px;display:flex;justify-content:space-between;align-items:center;font-size:20px;color:#6b6b72}
.foot .b{display:flex;align-items:center;gap:10px;color:#a1a1aa;font-weight:600}
.panel{background:#121214;border:1.5px solid #27272a;border-radius:20px}
.bar{height:14px;background:#1f1f23;border-radius:8px}.bar>i{display:block;height:14px;border-radius:8px}
.dot{width:14px;height:14px;border-radius:50%;display:inline-block}`;
const foot = (src) => `<div class="foot"><div class="b">${icon(28)}<span>Qeyhole</span></div><div>${src || 'qeyhole.xyz'}</div></div>`;
const art = (inner, src) => `<div class="art"><div class="dots"></div><div class="rel" style="height:680px;display:flex;flex-direction:column;justify-content:center;margin-top:-20px"><div>${inner}</div></div>${foot(src)}</div>`;
const imgs = [];

// 1 public key, not seed phrase
imgs.push(['01-public-key.png', art(`<div style="display:flex;align-items:center;justify-content:space-between;height:auto">
  <div style="max-width:950px"><div class="kicker">Q-Day 101</div>
  <h1 style="font-size:96px;letter-spacing:-3.5px">Your seed phrase<br>isn't the weak point.</h1>
  <div style="font-size:52px;font-weight:600;margin-top:34px;letter-spacing:-1px">Your <span class="serif">public key</span> is.</div></div>
  <div>${plate(420)}</div></div>`)]);

// 2 harvest now, decrypt later
const tl = [['Today', 'You sign a transaction', 'Public key is published on-chain', '#d4d4d8'], ['Every day', 'Keys pile up', 'Anyone can archive every public key', '#a1a1aa'], ['Q-Day', 'Keys get cracked', "Shor's algorithm turns public keys into private keys", '#d0625b']];
imgs.push(['02-harvest-now.png', art(`<div class="kicker">The quiet threat</div><h1>Harvest now. <span class="serif">Crack later.</span></h1>
  <div style="position:relative;margin-top:110px"><div style="position:absolute;left:0;right:0;top:15px;height:3px;background:linear-gradient(90deg,#3a3a40,#3a3a40 70%,#d0625b)"></div>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:40px;position:relative">${tl.map(([w, t, d, col]) => `<div><span class="dot" style="width:32px;height:32px;background:#0b0b0c;border:4px solid ${col}"></span>
  <div class="mono" style="font-size:24px;color:${col};margin-top:26px">${w}</div><div style="font-size:38px;font-weight:700;margin-top:10px;letter-spacing:-.8px">${t}</div><div class="muted" style="font-size:25px;margin-top:10px;line-height:1.4">${d}</div></div>`).join('')}</div></div>`)]);

// 3 34% BTC
const B = window.QD_BTC;
imgs.push(['03-btc-34.png', art(`<div style="display:flex;align-items:center;gap:80px">
  <div style="font-size:340px;font-weight:800;letter-spacing:-16px;line-height:.9">${B.pct}%</div>
  <div><div class="kicker">Bitcoin</div><div style="font-size:50px;font-weight:700;line-height:1.15;letter-spacing:-1.2px;margin-top:16px">of all BTC already has its public key <span class="serif">on-chain</span>.</div>
  <div class="muted" style="font-size:30px;margin-top:24px">≈ $${Math.round(B.usd / 1e9)}B reachable on Q-Day</div></div></div>`, 'Data: DefiLlama Quantum Readiness, ' + B.asOf)]);

// 4 P2PK
const p2pk = B.breakdown.find(b => b.type === 'P2PK');
imgs.push(['04-p2pk.png', art(`<div class="kicker">The oldest coins are the most exposed</div><h1>${p2pk.pct}% of all bitcoin sits in <span class="mono" style="font-size:62px">P2PK</span></h1>
  <div class="panel" style="margin-top:70px;padding:44px 50px;display:grid;grid-template-columns:1fr 1fr;gap:60px">
   <div><div class="muted" style="font-size:24px">Modern address (P2PKH / P2WPKH)</div><div class="mono" style="font-size:26px;margin-top:18px;line-height:1.6">OP_DUP OP_HASH160<br><span style="color:#5bb98c">&lt;hash of pubkey&gt;</span><br>OP_EQUALVERIFY OP_CHECKSIG</div><div style="font-size:24px;margin-top:20px;color:#5bb98c">Key hidden until first spend</div></div>
   <div><div class="muted" style="font-size:24px">Pay-to-PubKey (2009–2010 era)</div><div class="mono" style="font-size:26px;margin-top:18px;line-height:1.6"><span style="color:#d0625b">&lt;full public key&gt;</span><br>OP_CHECKSIG</div><div style="font-size:24px;margin-top:20px;color:#d0625b">Key visible forever. ≈ $${Math.round(p2pk.usd / 1e9)}B</div></div></div>`)]);

// 5 address reuse
imgs.push(['05-address-reuse.png', art(`<div class="kicker">One habit that matters</div><h1>Stop reusing addresses.</h1>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:64px">
   <div class="panel" style="padding:44px"><div style="font-size:26px;color:#5bb98c;font-weight:700">● Fresh address</div><div style="font-size:40px;font-weight:700;margin-top:18px;letter-spacing:-.8px">Only a hash is public</div><div class="muted" style="font-size:25px;margin-top:14px;line-height:1.45">A quantum computer has nothing to work with until you spend.</div></div>
   <div class="panel" style="padding:44px;border-color:#5a2f2c;background:#1a1112"><div style="font-size:26px;color:#d0625b;font-weight:700">● Reused address</div><div style="font-size:40px;font-weight:700;margin-top:18px;letter-spacing:-.8px">Public key is exposed</div><div class="muted" style="font-size:25px;margin-top:14px;line-height:1.45">You spent once, so whatever is left there is a target on Q-Day.</div></div></div>
  <div class="muted" style="font-size:24px;margin-top:34px">${B.breakdown[0].pct}% of all BTC sits in reused addresses.</div>`)]);

// 6 grade distribution
const list = window.QD_CHAINS.map(c => ({ c, ...S.scoreChain(c) }));
const cnt = g => list.filter(r => r.grade === g);
imgs.push(['06-only-2-ready.png', art(`<div class="kicker">25 chains scored</div><h1>Only <span class="serif">2</span> are ready for Q-Day.</h1>
  <div style="display:flex;height:90px;border-radius:16px;overflow:hidden;margin-top:70px">${Object.keys(GC).map(g => `<div style="flex:${cnt(g).length};background:${GC[g]};display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:800;color:#0b0b0c">${cnt(g).length}</div>`).join('')}</div>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:26px;margin-top:40px">${Object.keys(GC).map(g => `<div><div style="font-size:28px;font-weight:700"><span class="dot" style="background:${GC[g]};margin-right:10px"></span>${g}</div>
   <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:16px">${cnt(g).slice(0, 15).map(r => r.c.id === 'abelian' ? `<span style="width:40px;height:40px;border-radius:50%;background:#2a2a2e;display:grid;place-items:center;font-size:12px;font-weight:700">ABE</span>` : `<img src="${logo(r.c.id)}" style="width:40px;height:40px;border-radius:50%">`).join('')}</div></div>`).join('')}</div>`)]);

// 7 BTC vs ETH
const vs = ['bitcoin', 'ethereum'].map(id => ({ c: C(id), ...S.scoreChain(C(id)) }));
const partRow = (p, a, b) => `<div style="display:grid;grid-template-columns:1fr 280px 1fr;align-items:center;gap:30px;margin-top:26px">
  <div style="display:flex;align-items:center;gap:16px;justify-content:flex-end"><span class="mono" style="font-size:26px">${a}</span><div class="bar" style="width:330px;direction:rtl"><i style="width:${a / p.max * 100}%;background:#d4d4d8"></i></div></div>
  <div style="text-align:center;font-size:24px" class="muted">${p.label} <span class="mono">/${p.max}</span></div>
  <div style="display:flex;align-items:center;gap:16px"><div class="bar" style="width:330px"><i style="width:${b / p.max * 100}%;background:#d4d4d8"></i></div><span class="mono" style="font-size:26px">${b}</span></div></div>`;
imgs.push(['07-btc-vs-eth.png', art(`<div style="display:grid;grid-template-columns:1fr 280px 1fr;align-items:center;gap:30px">
  ${vs.map((v, i) => `<div style="display:flex;align-items:center;gap:22px;${i ? '' : 'justify-content:flex-end;flex-direction:row-reverse'}"><img src="${logo(v.c.id)}" style="width:96px;height:96px;border-radius:50%"><div style="text-align:${i ? 'left' : 'right'}"><div style="font-size:44px;font-weight:700">${v.c.name}</div><div style="font-size:26px;color:${GC[v.grade]}">${v.grade}</div></div><div class="mono" style="font-size:110px;font-weight:700;margin:0 20px">${v.score}</div></div>`).join('<div style="text-align:center;font-size:40px" class="muted serif">vs</div>')}</div>
  <div style="margin-top:56px">${S.PARTS.map(p => partRow(p, vs[0].parts[p.key], vs[1].parts[p.key])).join('')}</div>
  <div class="muted" style="font-size:22px;text-align:center;margin-top:44px">BTC: BIP-360 / BIP-361 drafted · ETH: post-quantum accounts on devnets</div>`, 'Quantum readiness score, 0–100')]);

// 8 admin key
imgs.push(['08-admin-key.png', art(`<div class="kicker">Token risk nobody checks</div><h1>Your token's admin key<br>may already be <span class="serif">exposed</span>.</h1>
  <div class="panel" style="margin-top:56px;padding:40px 46px;display:flex;gap:40px;align-items:center">
   <div style="width:84px;height:84px;border-radius:50%;background:#2a2a2e;display:grid;place-items:center;font-weight:800;font-size:24px">USDT</div>
   <div style="flex:1"><div style="font-size:32px;font-weight:700">Tether USD · BSC</div><div class="muted" style="font-size:24px;margin-top:8px">Owner wallet has sent <b style="color:#ededed">2,196</b> transactions, so its public key is on-chain.</div></div>
   <div style="text-align:right"><div style="font-size:24px;padding:8px 20px;border:1.5px solid #d0625b;border-radius:999px;color:#d0625b;display:inline-block">High risk</div><div class="muted" style="font-size:20px;margin-top:12px">On Q-Day: admin takeover</div></div></div>
  <div class="muted" style="font-size:24px;margin-top:30px">Mint · pause · blacklist · upgrade: whoever holds the admin key controls them.</div>`, 'qeyhole.xyz/scan')]);

// 9 PQ signature sizes
const sig = [['Ed25519', 'today', 64, 32], ['ECDSA secp256k1', 'today', 72, 33], ['FN-DSA / Falcon-512', 'post-quantum', 666, 897], ['ML-DSA-44', 'post-quantum', 2420, 1312], ['SLH-DSA-128s', 'post-quantum', 7856, 32]];
const maxS = 7856;
imgs.push(['09-pq-signature-sizes.png', art(`<div class="kicker">Why migration is hard</div><h1>Post-quantum signatures are <span class="serif">big</span>.</h1>
  <div style="margin-top:56px">${sig.map(([n, k, s, pk]) => `<div style="display:grid;grid-template-columns:330px 1fr 150px;align-items:center;gap:26px;margin-top:24px">
   <div><div style="font-size:28px;font-weight:700">${n}</div><div style="font-size:19px;color:${k === 'today' ? '#8a8a90' : '#c9a24a'}">${k} · pubkey ${pk} B</div></div>
   <div class="bar" style="height:26px;border-radius:8px"><i style="height:26px;border-radius:8px;width:${Math.max(.6, s / maxS * 100)}%;background:${k === 'today' ? '#6b6b72' : '#d4d4d8'}"></i></div>
   <div class="mono" style="font-size:28px;text-align:right">${s.toLocaleString('en-US')} B</div></div>`).join('')}</div>`, 'Signature size in bytes · NIST FIPS 204 / 205, Falcon spec')]);

// 10 ask your agent
imgs.push(['10-ask-your-agent.png', art(`<div class="kicker">Qeyhole MCP</div><h1>Just ask your AI agent.</h1>
  <div style="margin-top:50px;display:flex;flex-direction:column;gap:22px">
   <div style="align-self:flex-end;background:#ededed;color:#0b0b0c;font-size:30px;font-weight:600;padding:22px 30px;border-radius:26px 26px 6px 26px">Is this token on Base quantum-safe?</div>
   <div class="panel" style="align-self:flex-start;max-width:1150px;padding:28px 32px;border-radius:26px 26px 26px 6px;font-size:27px;line-height:1.5">
    <div class="mono muted" style="font-size:20px;margin-bottom:8px">qeyhole · scan_token</div>
    Base scores <b>${S.scoreChain(C('base')).score}/100</b> (<span style="color:${GC.Vulnerable}">Vulnerable</span>): it signs with ECDSA on secp256k1 and has no post-quantum path yet. Next I'll check the token's owner wallet: if it has signed transactions, its admin key is already exposed.</div></div>
  <div class="mono muted" style="font-size:22px;margin-top:36px">claude mcp add --transport http qeyhole https://www.qeyhole.xyz/api/mcp</div>`)]);

(async () => {
  const b = await chromium.launch();
  for (const [name, body] of imgs) {
    const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
    const tmp = path.join(os.tmpdir(), 'qposts-' + name + '.html');
    fs.writeFileSync(tmp, `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`);
    await p.goto('file://' + tmp); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(__dirname, name), clip: { x: 0, y: 0, width: 1600, height: 900 } });
    await p.close(); fs.rmSync(tmp);
  }
  await b.close(); console.log(imgs.length, 'images');
})();
