(function () {
  "use strict";
  const { esc, avatar, GRADE_COLOR } = window.QD;
  const S = window.QD_SCORE;
  const $ = (sel) => document.querySelector(sel);
  const { rows } = S.scanAll(window.QD_CHAINS);

  const state = { scanned: new Set(), q: "", grade: "", running: false };

  // ---------- Cards ----------
  function ring(score, color) {
    const r = 26, c = 2 * Math.PI * r;
    return `<svg class="ring" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="${r}" class="ring-bg"/>
      <circle cx="32" cy="32" r="${r}" class="ring-fg" stroke="${color}" stroke-dasharray="${(score / 100) * c} ${c}" transform="rotate(-90 32 32)"/>
      <text x="32" y="37" text-anchor="middle">${score}</text></svg>`;
  }
  function card(c) {
    const done = state.scanned.has(c.id);
    if (!done) {
      return `<article class="scan-card pending"><div class="sc-head"><span class="chain">${avatar(c)}${esc(c.name)}</span><span class="muted small-t">waiting…</span></div>
        <div class="skeleton"></div><div class="skeleton short"></div></article>`;
    }
    const color = GRADE_COLOR[c.grade];
    return `<article class="scan-card">
      <div class="sc-head">
        <span class="chain">${avatar(c)}<span>${esc(c.name)}<small>#${c.rank}${c.ticker ? " · " + esc(c.ticker) : ""}</small></span></span>
        ${ring(c.score, color)}
      </div>
      <span class="pill g-${c.grade.toLowerCase()}">${c.grade}</span>
      <div class="sc-parts">
        ${S.PARTS.map((p) => `<div><span>${p.label}</span><span class="bar"><span style="width:${(c.parts[p.key] / p.max) * 100}%;background:var(--muted)"></span></span><b>${c.parts[p.key]}/${p.max}</b></div>`).join("")}
      </div>
      <div class="sc-facts">
        <span class="badge st-${c.stage.toLowerCase()}">${c.stage}</span>
        <span class="muted">${esc(S.EXPOSURE_LABEL[c.exposure])} · ${esc((c.curves[0] === "—" ? c.schemes : c.curves).join(", "))}</span>
      </div>
    </article>`;
  }

  function visible() {
    const q = state.q.toLowerCase();
    return rows.filter((c) => (!q || [c.name, c.ticker, c.id].some((s) => s.toLowerCase().includes(q)))
      && (!state.grade || (state.scanned.has(c.id) && c.grade === state.grade)));
  }
  function renderGrid() {
    const list = visible();
    $("#scan-grid").innerHTML = list.length ? list.map(card).join("") : '<p class="muted empty">No networks match.</p>';
  }

  // ---------- Summary ----------
  function renderSummary() {
    const done = rows.filter((c) => state.scanned.has(c.id));
    const avg = done.length ? Math.round(done.reduce((s, c) => s + c.score, 0) / done.length) : 0;
    const counts = { Ready: 0, Preparing: 0, Exposed: 0, Vulnerable: 0 };
    done.forEach((c) => counts[c.grade]++);
    const total = done.length || 1;
    $("#scan-summary").innerHTML = `
      <div class="stat"><div class="label">Networks scanned</div><div class="value">${done.length}<small>/${rows.length}</small></div></div>
      <div class="stat"><div class="label">Average score</div><div class="value">${done.length ? avg : "–"}<small>/100</small></div><div class="sub">${done.length ? S.grade(avg) : "&nbsp;"}</div></div>
      <div class="stat wide"><div class="label">Grade distribution</div>
        <div class="dist">${Object.entries(counts).map(([g, n]) => n ? `<span style="flex:${n / total};background:${GRADE_COLOR[g]}" title="${g}: ${n}"></span>` : "").join("")}</div>
        <div class="dist-legend">${Object.entries(counts).map(([g, n]) => `<span><i style="background:${GRADE_COLOR[g]}"></i>${g} <b>${n}</b></span>`).join("")}</div>
      </div>`;
  }

  // ---------- Scan run ----------
  function runScan() {
    if (state.running) return;
    state.running = true;
    state.scanned.clear();
    $("#scan-btn").disabled = true;
    $("#scan-btn").textContent = "Scanning…";
    renderGrid(); renderSummary();
    let i = 0;
    const step = () => {
      const c = rows[i];
      state.scanned.add(c.id);
      i++;
      $("#progress-fill").style.width = (i / rows.length) * 100 + "%";
      $("#scan-status").textContent = i < rows.length ? `Scanning ${c.name}… (${i}/${rows.length})` : `Scan complete · ${rows.length} networks · ${new Date().toLocaleTimeString()}`;
      renderGrid(); renderSummary();
      if (i < rows.length) setTimeout(step, 90);
      else {
        state.running = false;
        $("#scan-btn").disabled = false;
        $("#scan-btn").textContent = "Scan again";
      }
    };
    step();
  }

  // ---------- MCP box ----------
  const base = location.protocol.startsWith("http") ? location.origin : "https://quantumdoor.vercel.app";
  const url = base + "/api/mcp";
  $("#mcp-url").textContent = url;
  $("#mcp-cli").textContent = `claude mcp add --transport http quantum-door ${url}`;
  $("#mcp-json").textContent = JSON.stringify({ mcpServers: { "quantum-door": { type: "http", url } } }, null, 2);
  document.querySelectorAll(".copy").forEach((b) => b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(document.getElementById(b.dataset.copy).textContent);
      b.textContent = "Copied";
    } catch { b.textContent = "Copy failed"; }
    setTimeout(() => (b.textContent = "Copy"), 1500);
  }));
  $("#try-btn").addEventListener("click", async () => {
    const out = $("#try-out");
    out.hidden = false;
    out.textContent = "Calling…";
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "scan_all_networks", arguments: {} } }),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const sc = data.result?.structuredContent;
      out.textContent = JSON.stringify(sc ? { summary: sc.summary, top: sc.networks.slice(0, 5) } : data, null, 2);
    } catch (e) {
      out.textContent = `Could not reach ${url} (${e.message}). The MCP endpoint runs on the deployed site (Vercel), not on a plain static file server.`;
    }
  });

  // ---------- Events ----------
  $("#scan-btn").addEventListener("click", runScan);
  $("#scan-search").addEventListener("input", (e) => { state.q = e.target.value; renderGrid(); });
  document.querySelectorAll("#grade-chips .chip").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("#grade-chips .chip").forEach((x) => x.classList.toggle("active", x === b));
    state.grade = b.dataset.grade;
    renderGrid();
  }));

  renderGrid();
  renderSummary();
  runScan();
})();
