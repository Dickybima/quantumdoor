(function () {
  "use strict";
  const { esc } = window.QD;
  const $ = (sel) => document.querySelector(sel);
  const API = location.protocol.startsWith("http") ? "/api/token" : "https://www.qeyhole.xyz/api/token";

  const money = (n) => {
    if (n === null || n === undefined || isNaN(n)) return "–";
    if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
    if (n >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
    return "$" + n.toFixed(2);
  };
  const price = (n) => {
    if (n === null || n === undefined) return "–";
    if (n >= 1) return "$" + n.toLocaleString("en-US", { maximumFractionDigits: 4 });
    const s = n.toPrecision(4);
    return "$" + (Number(s) < 1e-6 ? Number(s).toExponential(3) : s);
  };
  const pctChange = (n) => (n === null || n === undefined ? "" : `<span class="chg ${n >= 0 ? "up" : "down"}">${n >= 0 ? "+" : ""}${n.toFixed(2)}%</span>`);
  const short = (a) => (a && a.length > 14 ? a.slice(0, 6) + "…" + a.slice(-4) : a || "");
  const age = (ms) => {
    if (!ms) return "–";
    const d = (Date.now() - ms) / 86400000;
    return d < 1 ? Math.max(1, Math.round(d * 24)) + "h" : d < 60 ? Math.round(d) + "d" : d < 730 ? Math.round(d / 30) + "mo" : (d / 365).toFixed(1) + "y";
  };
  const ICON = { ok: "✓", warn: "!", danger: "✕", unknown: "?" };
  const LEVEL_CLS = { "Looks OK": "ok", Caution: "warn", "High risk": "danger", Unknown: "unknown", Low: "ok", Medium: "warn", High: "danger" };
  const checkList = (items) => `<ul class="checks">${items.map((c) => `
    <li class="ck ${c.status}"><span class="ck-i" aria-label="${c.status}">${ICON[c.status]}</span>
      <div><b>${esc(c.label)}</b><span>${esc(c.detail)}</span></div></li>`).join("")}</ul>`;
  const safeUrl = (u) => (/^https:\/\//i.test(u || "") ? u : null);

  function render(d) {
    const t = d.token, m = d.market, q = d.quantum;
    const img = safeUrl(t.imageUrl);
    const sym = t.symbol || "?";
    const links = [
      m && safeUrl(m.pairUrl) ? `<a href="${esc(m.pairUrl)}" target="_blank" rel="noopener">DexScreener ↗</a>` : "",
      safeUrl(d.network.explorerUrl) ? `<a href="${esc(d.network.explorerUrl)}" target="_blank" rel="noopener">Explorer ↗</a>` : "",
      ...(m?.websites || []).filter(safeUrl).slice(0, 1).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener nofollow">Website ↗</a>`),
      ...(m?.socials || []).filter((s) => safeUrl(s.url)).slice(0, 2).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener nofollow">${esc(s.type || "Social")} ↗</a>`),
    ].filter(Boolean).join("");
    const nq = q.network;

    return `
      <div class="tk-head">
        <div class="tk-id">
          ${img ? `<img class="tk-logo" src="${esc(img)}" alt="" onerror="this.outerHTML=this.dataset.fallback" data-fallback="${esc(`<span class="tk-logo ph">${esc(sym.slice(0, 3))}</span>`)}">` : `<span class="tk-logo ph">${esc(sym.slice(0, 3))}</span>`}
          <div>
            <div class="tk-name">${esc(t.name || "Unknown token")} <span class="muted">${esc(sym)}</span>${window.QD && QD.QEY && String(t.address).toLowerCase() === QD.QEY.address ? ' <span class="official-badge">Official Qeyhole token</span>' : ""}</div>
            <div class="tk-meta"><span class="net-badge">${esc(d.network.name)}</span>
              <code class="addr" title="${esc(t.address)}">${esc(short(t.address))}</code>
              <button class="btn tiny" type="button" data-copy-addr="${esc(t.address)}">Copy</button></div>
          </div>
        </div>
        <div class="tk-links">${links}</div>
      </div>
      ${d.alsoFoundOn.length ? `<p class="muted small-note">Also deployed at this address on ${d.alsoFoundOn.map((n) => `<a href="#" data-rescan="${esc(n.id)}">${esc(n.name)}</a>`).join(", ")}.</p>` : ""}

      <div class="tk-stats">
        <div><span>Price</span><b>${price(m?.priceUsd)}</b>${pctChange(m?.change24h)}</div>
        <div><span>Market cap</span><b>${money(m?.marketCap ?? m?.fdv)}</b></div>
        <div><span>Liquidity</span><b>${money(m?.liquidityUsd)}</b></div>
        <div><span>Volume 24h</span><b>${money(m?.volume24h)}</b></div>
        <div><span>Holders</span><b>${d.holders?.count ? d.holders.count.toLocaleString("en-US") : "–"}</b>${d.holders?.top10Pct ? `<small>top 10: ${d.holders.top10Pct.toFixed(1)}%</small>` : ""}</div>
        <div><span>Top pair age</span><b>${age(m?.pairCreatedAt)}</b>${m ? `<small>${m.pairCount} pair${m.pairCount > 1 ? "s" : ""}</small>` : ""}</div>
      </div>
      ${!m ? '<p class="muted small-note">No trading pairs found on DexScreener.</p>' : ""}

      <div class="tk-grid">
        <div class="tk-panel">
          <div class="tk-panel-head"><h3>Contract security</h3><span class="lvl ${LEVEL_CLS[d.securityLevel]}">${esc(d.securityLevel)}</span></div>
          ${d.security.length ? checkList(d.security) : '<p class="muted">No security data available.</p>'}
          <dl class="tk-facts">
            <dt>Total supply</dt><dd>${esc(t.totalSupply || "–")}</dd>
            <dt>Decimals</dt><dd>${t.decimals ?? "–"}</dd>
            ${t.program ? `<dt>Program</dt><dd>${esc(t.program)}</dd>` : ""}
            ${t.creator ? `<dt>Creator</dt><dd><code title="${esc(t.creator)}">${esc(short(t.creator))}</code></dd>` : ""}
          </dl>
        </div>
        <div class="tk-panel">
          <div class="tk-panel-head"><h3>Quantum exposure</h3><span class="lvl ${LEVEL_CLS[q.level]}">${esc(q.level)} risk</span></div>
          ${nq ? `<div class="nq"><span>Network readiness</span><b>${nq.score}/100</b><span class="pill g-${nq.grade.toLowerCase()}">${nq.grade}</span><a href="chains.html">details</a></div>` : ""}
          ${checkList(q.checks)}
          ${q.admin.address && !/^0x0+$/.test(q.admin.address) ? `<p class="muted small-note">Admin address: <code title="${esc(q.admin.address)}">${esc(short(q.admin.address))}</code></p>` : ""}
        </div>
      </div>
      <p class="muted small-note">Sources: ${esc(d.sources.join(", ") || "none")} · scanned ${new Date(d.scannedAt).toLocaleTimeString()}${d.errors.length ? ` · unavailable: ${esc(d.errors.map((e) => e.split(":")[0]).join(", "))}` : ""}. Not financial advice.</p>`;
  }

  async function scan(address, network) {
    const out = $("#token-result");
    const btn = $("#ca-btn");
    btn.disabled = true; btn.textContent = "Scanning…";
    out.innerHTML = '<div class="tk-loading"><span class="spin"></span>Checking market data, contract security and key exposure…</div>';
    const params = new URLSearchParams({ ca: address });
    if (network !== "auto") params.set("network", network);
    history.replaceState(null, "", "?" + params.toString() + "#token");
    try {
      const res = await fetch(`${API}?address=${encodeURIComponent(address)}&network=${encodeURIComponent(network)}`);
      const ct = res.headers.get("content-type") || "";
      if (!ct.includes("json")) throw new Error("The token scan API runs on the deployed site (Vercel), not on a plain static file server.");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Scan failed");
      out.innerHTML = render(data);
    } catch (e) {
      out.innerHTML = `<div class="tk-error">${esc(e.message)}</div>`;
    } finally {
      btn.disabled = false; btn.textContent = "Scan token";
    }
  }

  $("#token-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const a = $("#ca").value.trim();
    if (a) scan(a, $("#ca-network").value);
  });
  $("#token-result").addEventListener("click", async (e) => {
    const r = e.target.closest("[data-rescan]");
    if (r) { e.preventDefault(); $("#ca-network").value = r.dataset.rescan; scan($("#ca").value.trim(), r.dataset.rescan); }
    const c = e.target.closest("[data-copy-addr]");
    if (c) {
      try { await navigator.clipboard.writeText(c.dataset.copyAddr); c.textContent = "Copied"; } catch { c.textContent = "Failed"; }
      setTimeout(() => (c.textContent = "Copy"), 1500);
    }
  });

  // Deep link: scan.html?ca=<address>&network=<id>
  const qs = new URLSearchParams(location.search);
  if (qs.get("ca")) {
    $("#ca").value = qs.get("ca");
    if (qs.get("network")) $("#ca-network").value = qs.get("network");
    scan(qs.get("ca"), $("#ca-network").value);
  }
})();
