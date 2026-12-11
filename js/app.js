(function () {
  "use strict";

  const BTC = window.QD_BTC;
  const CHAINS = window.QD_CHAINS;

  // ---------- Labels & ordering ----------
  const EXPOSURE = {
    always: { label: "Always", cls: "red", rank: 3 },
    "after-spend": { label: "After first spend", cls: "amber", rank: 2 },
    depends: { label: "Depends on address type", cls: "amber", rank: 1 },
    pq: { label: "Post-quantum keys", cls: "green", rank: 0 },
  };
  const STAGE_RANK = { None: 0, Research: 1, Proposal: 2, Testnet: 3, Mainnet: 4 };
  const USABLE = {
    Yes: { cls: "green", rank: 2 },
    "Experimental only": { cls: "amber", rank: 1 },
    No: { cls: "red", rank: 0 },
  };
  const LOGOS = new Set(["bitcoin", "ethereum", "solana", "algorand", "qrl", "starknet", "cardano", "sui", "aptos", "near", "polkadot", "cosmos", "xrpl", "bnb", "tron", "avalanche", "hedera", "litecoin", "dogecoin", "monero", "zcash"]);

  // ---------- Helpers ----------
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const hue = (str) => [...str].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 0);
  const initials = (c) => `<span class="avatar" style="background:hsl(${hue(c.id)} 55% 40%)">${esc(c.ticker.slice(0, 3))}</span>`;
  const avatar = (c) => LOGOS.has(c.id)
    ? `<img class="avatar" src="assets/logos/${c.id}.png" alt="" loading="lazy" onerror="this.outerHTML=this.dataset.fallback" data-fallback="${esc(initials(c))}">`
    : initials(c);
  function usd(n) {
    if (n >= 1e12) return "$" + (n / 1e12).toFixed(3) + "t";
    if (n >= 1e9) return "$" + (n / 1e9).toFixed(3) + "b";
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "m";
    return "$" + Math.round(n).toLocaleString("en-US");
  }
  const pct = (n) => (n < 0.1 ? "<0.1" : n.toFixed(1)) + "%";
  const fmtDate = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  function downloadCsv(name, rows) {
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ---------- Exposure card ----------
  function renderExposure() {
    const d = BTC.change30dPp;
    $("#exposure-card").innerHTML = `
      <div class="exp-title"><a href="#chart">Bitcoin Supply with Exposed Public Keys</a><span>as of ${fmtDate(BTC.asOf)}</span></div>
      <div class="exp-main">
        <div><span class="pct">${BTC.pct}%</span><span class="usd">${usd(BTC.usd)}</span></div>
        <div class="delta ${d < 0 ? "down" : "up"}">${d > 0 ? "+" : ""}${d.toFixed(2)}pp <span>over 30d</span></div>
      </div>
      <div class="exp-sub">By Exposure Type</div>
      ${BTC.breakdown.map((b) => `
        <div class="exp-row"><span class="t" title="${esc(b.note)}">${esc(b.type)}</span><span class="p">${pct(b.pct)}</span><span class="u">${usd(b.usd)}</span></div>`).join("")}
      <div class="exp-foot">
        <button class="btn" id="exp-csv" type="button">⬇ .csv</button>
        <span>Source: <a href="${esc(BTC.source.url)}" target="_blank" rel="noopener">${esc(BTC.source.name)}</a></span>
      </div>`;
    $("#exp-csv").addEventListener("click", () => downloadCsv("btc-exposure-breakdown.csv",
      [["Exposure type", "Share of supply (%)", "Value (USD)", "As of"], ...BTC.breakdown.map((b) => [b.type, b.pct, b.usd, BTC.asOf])]));
  }

  // ---------- Chart ----------
  const series = BTC.historyApprox.map(([ym, v]) => {
    const [y, m] = ym.split("-").map(Number);
    return { t: y + (m - 1) / 12, label: new Date(Date.UTC(y, m - 1)).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }), v };
  });

  function renderChart() {
    const el = $("#chart");
    const W = el.clientWidth, H = el.clientHeight;
    const m = { t: 8, r: 12, b: 26, l: 40 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const t0 = series[0].t, t1 = series[series.length - 1].t;
    const x = (t) => m.l + ((t - t0) / (t1 - t0)) * iw;
    const y = (v) => m.t + ih - (v / 100) * ih;
    const pts = series.map((p) => [x(p.t), y(p.v)]);
    const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
    const area = `${line}L${x(t1)} ${y(0)}L${x(t0)} ${y(0)}Z`;
    const yTicks = [0, 20, 40, 60, 80, 100];
    const xTicks = [];
    for (let yr = 2012; yr <= t1; yr += 3) xTicks.push(yr);

    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3b82f6" stop-opacity=".45"/><stop offset="1" stop-color="#3b82f6" stop-opacity=".03"/>
        </linearGradient></defs>
        <g class="grid">${yTicks.map((v) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/>`).join("")}</g>
        <g class="axis">
          ${yTicks.map((v) => `<text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join("")}
          ${xTicks.map((t) => `<text x="${x(t)}" y="${H - 6}" text-anchor="middle">${t}</text>`).join("")}
        </g>
        <path d="${area}" fill="url(#fill)"/>
        <path class="line" d="${line}"/>
        <line class="cross" y1="${m.t}" y2="${m.t + ih}" visibility="hidden"/>
        <circle class="marker" r="5" visibility="hidden"/>
        <rect class="hit" x="${m.l}" y="${m.t}" width="${iw}" height="${ih}" fill="transparent"/>
      </svg>
      <div class="tooltip"></div>`;

    const svg = el.querySelector("svg"), cross = el.querySelector(".cross"), marker = el.querySelector(".marker"), tip = el.querySelector(".tooltip");
    function show(evt) {
      const r = svg.getBoundingClientRect();
      const px = ((evt.clientX - r.left) / r.width) * W;
      let i = 0;
      pts.forEach((p, k) => { if (Math.abs(p[0] - px) < Math.abs(pts[i][0] - px)) i = k; });
      const [cx, cy] = pts[i];
      cross.setAttribute("x1", cx); cross.setAttribute("x2", cx); cross.setAttribute("visibility", "visible");
      marker.setAttribute("cx", cx); marker.setAttribute("cy", cy); marker.setAttribute("visibility", "visible");
      tip.innerHTML = `${series[i].label}<br><b>≈ ${series[i].v}%</b> of supply`;
      tip.style.left = (cx / W) * r.width + "px";
      tip.style.top = (cy / H) * r.height + "px";
      tip.style.opacity = 1;
    }
    function hide() { cross.setAttribute("visibility", "hidden"); marker.setAttribute("visibility", "hidden"); tip.style.opacity = 0; }
    const hit = el.querySelector(".hit");
    hit.addEventListener("pointermove", show);
    hit.addEventListener("pointerleave", hide);
  }

  // ---------- Table ----------
  const state = { sort: null, asc: true, q: "" };
  const sortValue = {
    name: (c) => c.name.toLowerCase(),
    exposure: (c) => EXPOSURE[c.exposure].rank,
    rotation: (c) => (c.rotation ? 1 : 0),
    stage: (c) => STAGE_RANK[c.stage],
    usable: (c) => USABLE[c.usable].rank,
  };

  function row(c) {
    const ex = EXPOSURE[c.exposure];
    return `
      <tr data-id="${c.id}" tabindex="0">
        <td><span class="chain">${avatar(c)}${esc(c.name)}</span></td>
        <td title="${esc(c.curves.join(", ") + " · " + c.schemes.join(", "))}"><div class="two"><span>${esc(c.curves.join(", "))}</span><span class="sub">${esc(c.schemes.join(", "))}</span></div></td>
        <td><div class="two"><span class="status ${ex.cls}">${ex.label}</span><span class="sub clip" title="${esc(c.exposureNote)}">${esc(c.exposureNote)}</span></div></td>
        <td><span class="status ${c.rotation ? "green" : "red"}">${c.rotation ? "Yes" : "No, funds must move"}</span></td>
        <td><div class="two"><span class="badge st-${c.stage.toLowerCase()}">${c.stage}</span><span class="sub clip stage-note" title="${esc(c.stageNote)}">${esc(c.stageNote)}</span></div></td>
        <td>${c.families.length || c.pqSchemes.length
          ? `<div class="two"><span class="fams">${c.families.map((f) => `<span class="fam">${esc(f)}</span>`).join("")}</span><span class="sub clip" title="${esc(c.pqSchemes.join(", "))}">${esc(c.pqSchemes.join(", "))}</span></div>`
          : '<span class="muted">—</span>'}</td>
        <td><span class="status ${USABLE[c.usable].cls}">${c.usable}</span></td>
      </tr>`;
  }

  function filtered() {
    const q = state.q.toLowerCase();
    const rows = CHAINS.filter((c) => !q || [c.name, c.ticker, ...c.curves, ...c.schemes, ...c.pqSchemes].some((s) => s.toLowerCase().includes(q)));
    if (state.sort) {
      const fn = sortValue[state.sort];
      rows.sort((a, b) => { const x = fn(a), y = fn(b); return (x < y ? -1 : x > y ? 1 : 0) * (state.asc ? 1 : -1); });
    }
    return rows;
  }

  function renderTable() {
    const rows = filtered();
    $("#table tbody").innerHTML = rows.map(row).join("");
    $("#count").textContent = `${rows.length} of ${CHAINS.length} chains · click a row for details`;
    document.querySelectorAll("th[data-sort]").forEach((th) => {
      th.classList.toggle("sorted", th.dataset.sort === state.sort);
      th.classList.toggle("asc", th.dataset.sort === state.sort && state.asc);
    });
  }

  // ---------- Drawer ----------
  function openDrawer(id) {
    const c = CHAINS.find((x) => x.id === id);
    if (!c) return;
    const ex = EXPOSURE[c.exposure];
    $("#drawer-body").innerHTML = `
      <h2>${avatar(c)} ${esc(c.name)}</h2>
      <div class="muted">${esc(c.ticker)}</div>
      <dl>
        <dt>Signs with</dt><dd>${esc(c.curves.join(", "))}<br><span class="muted">${esc(c.schemes.join(", "))}</span></dd>
        <dt>Key exposure</dt><dd><span class="status ${ex.cls}">${ex.label}</span><br><span class="muted">${esc(c.exposureNote)}</span></dd>
        <dt>Key rotation</dt><dd>${c.rotation ? "Yes, keep the address and swap the key" : "No, funds must move to a new address"}</dd>
        <dt>PQ stage</dt><dd><span class="badge st-${c.stage.toLowerCase()}">${c.stage}</span><br><span class="muted">${esc(c.stageNote)}</span></dd>
        <dt>PQ scheme</dt><dd>${c.pqSchemes.length ? esc(c.pqSchemes.join(", ")) : "—"}${c.families.length ? `<br><span class="muted">${esc(c.families.join(" · "))}</span>` : ""}</dd>
        <dt>Usable today</dt><dd><span class="status ${USABLE[c.usable].cls}">${c.usable}</span></dd>
      </dl>
      <h3>Notes</h3>
      <p>${esc(c.notes)}</p>`;
    $("#drawer").classList.add("open");
    $("#drawer").setAttribute("aria-hidden", "false");
  }
  function closeDrawer() {
    $("#drawer").classList.remove("open");
    $("#drawer").setAttribute("aria-hidden", "true");
  }

  // ---------- Events ----------
  $("#search").addEventListener("input", (e) => { state.q = e.target.value; renderTable(); });
  document.querySelectorAll("th[data-sort]").forEach((th) => th.addEventListener("click", () => {
    const key = th.dataset.sort;
    if (state.sort === key) state.asc = !state.asc;
    else { state.sort = key; state.asc = key === "name"; }
    renderTable();
  }));
  const tbody = $("#table tbody");
  tbody.addEventListener("click", (e) => { const tr = e.target.closest("tr"); if (tr) openDrawer(tr.dataset.id); });
  tbody.addEventListener("keydown", (e) => { if (e.key === "Enter") { const tr = e.target.closest("tr"); if (tr) openDrawer(tr.dataset.id); } });
  $("#drawer-close").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });
  $("#table-csv").addEventListener("click", () => downloadCsv("quantum-readiness-by-chain.csv", [
    ["Chain", "Curves", "Schemes", "Key exposure", "Key rotation", "PQ stage", "PQ stage note", "PQ families", "PQ schemes", "Usable today"],
    ...filtered().map((c) => [c.name, c.curves.join("; "), c.schemes.join("; "), EXPOSURE[c.exposure].label, c.rotation ? "Yes" : "No",
      c.stage, c.stageNote, c.families.join("; "), c.pqSchemes.join("; "), c.usable]),
  ]));
  $("#chart-csv").addEventListener("click", () => downloadCsv("btc-exposed-supply-approx.csv",
    [["Month", "Approx. share of supply (%)"], ...BTC.historyApprox]));
  let resizeTimer;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(renderChart, 120); });
  $("#year").textContent = new Date().getFullYear();

  renderExposure();
  renderChart();
  renderTable();
})();
