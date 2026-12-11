(function () {
  "use strict";

  const ROADMAP_LABELS = ["None", "Discussion", "Research / proposal", "Spec / testnet", "Live"];
  const LEVEL_RANK = { low: 0, medium: 1, high: 2 };
  const GRADE_RANK = { Ready: 3, Preparing: 2, Exposed: 1, Vulnerable: 0 };
  const GRADE_COLOR = { Ready: "var(--ready)", Preparing: "var(--preparing)", Exposed: "var(--exposed)", Vulnerable: "var(--vulnerable)" };

  // ---------- Scoring ----------
  function scoreParts(c) {
    return {
      signature: c.pqNative ? 40 : c.pqOption ? 20 : 0,
      roadmap: c.roadmap * 7.5,
      exposure: { low: 20, medium: 10, high: 0 }[c.exposure],
      agility: { high: 10, medium: 5, low: 0 }[c.agility],
    };
  }
  function grade(score) {
    if (score >= 80) return "Ready";
    if (score >= 50) return "Preparing";
    if (score >= 25) return "Exposed";
    return "Vulnerable";
  }

  const chains = window.QD_CHAINS.map((c) => {
    const parts = scoreParts(c);
    const score = Math.round(Object.values(parts).reduce((a, b) => a + b, 0));
    return { ...c, parts, score, grade: grade(score) };
  })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .map((c, i) => ({ ...c, rank: i + 1 }));

  // ---------- Helpers ----------
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  function hue(str) { let h = 0; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; }
  const LOGOS = new Set(["bitcoin","ethereum","solana","algorand","qrl","starknet","cardano","sui","aptos","near","polkadot","cosmos","xrpl","bnb","tron","avalanche","hedera","litecoin","dogecoin","monero","zcash"]);
  const initials = (c) => `<span class="avatar" style="background:hsl(${hue(c.id)} 60% 40%)">${esc(c.ticker.slice(0, 3))}</span>`;
  const avatar = (c) => LOGOS.has(c.id)
    ? `<img class="avatar logo-img" src="assets/logos/${c.id}.png" alt="${esc(c.name)} logo" loading="lazy" onerror="this.outerHTML=this.dataset.fallback" data-fallback="${esc(initials(c))}">`
    : initials(c);
  const steps = (n) => `<span class="steps">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const bar = (v, max, color) => `<span class="bar"><span style="width:${(v / max) * 100}%;background:${color}"></span></span>`;

  // ---------- Stats ----------
  function renderStats() {
    const avg = Math.round(chains.reduce((a, c) => a + c.score, 0) / chains.length);
    const native = chains.filter((c) => c.pqNative).length;
    const option = chains.filter((c) => c.pqOption && !c.pqNative).length;
    const highExp = chains.filter((c) => c.exposure === "high").length;
    const cards = [
      ["Chains tracked", chains.length, "L0, L1 and L2 networks"],
      ["Average score", `${avg}/100`, grade(avg)],
      ["PQ-native chains", native, `${option} more offer an opt-in PQ option`],
      ["High key exposure", highExp, "public key is visible on-chain"],
    ];
    $("#stats").innerHTML = cards.map(([l, v, s]) =>
      `<div class="stat"><div class="label">${l}</div><div class="value">${v}</div><div class="sub">${s}</div></div>`).join("");
  }

  // ---------- Table ----------
  const state = { sort: "rank", asc: true, q: "", grade: "", type: "" };
  const sortValue = {
    rank: (c) => c.rank, name: (c) => c.name.toLowerCase(), score: (c) => c.score,
    grade: (c) => GRADE_RANK[c.grade], roadmap: (c) => c.roadmap,
    exposure: (c) => LEVEL_RANK[c.exposure], agility: (c) => LEVEL_RANK[c.agility],
    etaYear: (c) => c.etaYear ?? 9999,
  };

  function renderTable() {
    const q = state.q.toLowerCase();
    let rows = chains.filter((c) =>
      (!q || [c.name, c.ticker, ...c.sig].some((s) => s.toLowerCase().includes(q))) &&
      (!state.grade || c.grade === state.grade) &&
      (!state.type || c.type === state.type));
    const fn = sortValue[state.sort];
    rows.sort((a, b) => { const x = fn(a), y = fn(b); return (x < y ? -1 : x > y ? 1 : 0) * (state.asc ? 1 : -1); });

    $("#table tbody").innerHTML = rows.map((c) => `
      <tr data-id="${c.id}" tabindex="0">
        <td class="muted">${c.rank}</td>
        <td><div class="chain">${avatar(c)}<div><div>${esc(c.name)}</div><div class="ticker">${esc(c.ticker)} · ${c.type}</div></div></div></td>
        <td><div class="score">${bar(c.score, 100, GRADE_COLOR[c.grade])}${c.score}</div></td>
        <td><span class="pill g-${c.grade.toLowerCase()}">${c.grade}</span></td>
        <td class="sig" title="${esc(c.sig.join(", "))}">${esc(c.sig.join(", "))}</td>
        <td>${steps(c.roadmap)}<span class="muted small">${ROADMAP_LABELS[c.roadmap]}</span></td>
        <td class="lvl-${c.exposure}">${cap(c.exposure)}</td>
        <td class="agi-${c.agility}">${cap(c.agility)}</td>
        <td>${c.etaYear ? (c.etaYear <= new Date().getFullYear() ? "Live" : "~" + c.etaYear) : '<span class="muted">Unknown</span>'}</td>
      </tr>`).join("");
    $("#count").textContent = `Showing ${rows.length} of ${chains.length} chains. Click a row for details.`;

    document.querySelectorAll("th[data-sort]").forEach((th) => {
      th.classList.toggle("sorted", th.dataset.sort === state.sort);
      th.classList.toggle("asc", th.dataset.sort === state.sort && state.asc);
    });
  }

  // ---------- Drawer ----------
  function openDrawer(id) {
    const c = chains.find((x) => x.id === id);
    if (!c) return;
    const p = c.parts;
    const color = GRADE_COLOR[c.grade];
    $("#drawer-body").innerHTML = `
      <h2>${avatar(c)} ${esc(c.name)}</h2>
      <div class="muted">${esc(c.ticker)} · ${c.type} · Rank #${c.rank}</div>
      <p><span class="big-score" style="color:${color}">${c.score}</span><span class="muted"> / 100</span>
         &nbsp;<span class="pill g-${c.grade.toLowerCase()}">${c.grade}</span></p>
      <div class="breakdown">
        <div><span>Signature security</span>${bar(p.signature, 40, color)}<span>${p.signature}/40</span></div>
        <div><span>Migration roadmap</span>${bar(p.roadmap, 30, color)}<span>${p.roadmap}/30</span></div>
        <div><span>Key exposure</span>${bar(p.exposure, 20, color)}<span>${p.exposure}/20</span></div>
        <div><span>Crypto agility</span>${bar(p.agility, 10, color)}<span>${p.agility}/10</span></div>
      </div>
      <dl>
        <dt>Signatures</dt><dd>${c.sig.map(esc).join("<br>")}</dd>
        <dt>PQ by default</dt><dd>${c.pqNative ? "Yes" : "No"}</dd>
        <dt>PQ option</dt><dd>${c.pqOption ? "Available" : "Not available"}</dd>
        <dt>Roadmap</dt><dd>${ROADMAP_LABELS[c.roadmap]}</dd>
        <dt>Key exposure</dt><dd class="lvl-${c.exposure}">${cap(c.exposure)}</dd>
        <dt>Crypto agility</dt><dd>${cap(c.agility)}</dd>
        <dt>Est. PQ default</dt><dd>${c.etaYear ?? "Unknown"}</dd>
      </dl>
      <h3>Notes</h3>
      <p class="muted">${esc(c.notes)}</p>
      ${c.links.length ? `<h3>Sources</h3><ul>${c.links.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join("")}</ul>` : ""}`;
    $("#drawer").classList.add("open");
    $("#drawer").setAttribute("aria-hidden", "false");
  }
  function closeDrawer() {
    $("#drawer").classList.remove("open");
    $("#drawer").setAttribute("aria-hidden", "true");
  }

  // ---------- Simulator ----------
  function renderSim() {
    const year = Number($("#qday").value);
    $("#qday-out").textContent = year;
    const safe = chains.filter((c) => c.etaYear && c.etaYear < year);
    const risk = chains.filter((c) => !(c.etaYear && c.etaYear < year));
    const li = (c) => `<li>${esc(c.name)}${c.etaYear ? ` <span class="muted">~${c.etaYear}</span>` : ""}</li>`;
    $("#sim-safe").innerHTML = safe.map(li).join("") || '<li class="muted">None</li>';
    $("#sim-risk").innerHTML = risk.map(li).join("") || '<li class="muted">None</li>';
  }

  // ---------- Events ----------
  $("#search").addEventListener("input", (e) => { state.q = e.target.value; renderTable(); });
  $("#filter-grade").addEventListener("change", (e) => { state.grade = e.target.value; renderTable(); });
  $("#filter-type").addEventListener("change", (e) => { state.type = e.target.value; renderTable(); });
  document.querySelectorAll("th[data-sort]").forEach((th) => th.addEventListener("click", () => {
    const key = th.dataset.sort;
    if (state.sort === key) state.asc = !state.asc;
    else { state.sort = key; state.asc = key === "rank" || key === "name" || key === "etaYear"; }
    renderTable();
  }));
  $("#table tbody").addEventListener("click", (e) => { const tr = e.target.closest("tr"); if (tr) openDrawer(tr.dataset.id); });
  $("#table tbody").addEventListener("keydown", (e) => { if (e.key === "Enter") { const tr = e.target.closest("tr"); if (tr) openDrawer(tr.dataset.id); } });
  $("#drawer-close").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });
  $("#qday").addEventListener("input", renderSim);
  $("#year").textContent = new Date().getFullYear();

  renderStats();
  renderTable();
  renderSim();
})();
