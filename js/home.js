(function () {
  "use strict";
  const { esc, avatar, GRADE_COLOR } = window.QD;
  const S = window.QD_SCORE;
  const { rows, summary } = S.scanAll(window.QD_CHAINS);
  const btc = window.QD_BTC;
  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  $("live-count").textContent = `Tracking ${summary.chains} networks`;
  $("btc-exposed").textContent = `${btc.pct}%`;

  // Logo strip (duplicated once so the loop is seamless).
  const items = rows.map((c) => `<span class="mq-item">${avatar(c)}<span>${esc(c.name)}</span><b>${c.score}</b></span>`).join("");
  $("marquee").innerHTML = items + `<span aria-hidden="true" class="mq-dup">${items}</span>`;

  // Mini chain preview in the bento card.
  const pick = ["bitcoin", "ethereum", "solana", "base"].map((id) => rows.find((r) => r.id === id)).filter(Boolean);
  $("mini-rows").innerHTML = pick.map((c) => `
    <div class="mini-row">${avatar(c)}<span>${esc(c.name)}</span><span class="badge st-${c.stage.toLowerCase()}">${c.stage}</span></div>`).join("");

  const desc = {
    exposure: "Are public keys hidden until spent, always visible, or already post-quantum?",
    stage: "Research → Proposal → Testnet → Mainnet.",
    usable: "Can an ordinary user hold funds under a PQ key on mainnet now?",
    rotation: "Can an account swap its key without moving funds?",
  };
  $("score-parts").innerHTML = S.PARTS.map((p) => `
    <div class="sp"><div class="sp-head"><b>${p.label}</b><span>up to ${p.max} pts</span></div>
    <div class="sp-bar"><span style="--w:${(p.max / 30) * 100}%"></span></div>
    <p>${desc[p.key]}</p></div>`).join("");

  $("top-list").innerHTML = rows.slice(0, 6).map((c) => `
    <li><span class="chain">${avatar(c)}${esc(c.name)}</span>
      <span class="tl-score" style="color:${GRADE_COLOR[c.grade]}">${c.score}</span>
      <span class="pill g-${c.grade.toLowerCase()}">${c.grade}</span></li>`).join("");

  // Reveal sections as they scroll into view.
  const els = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.15 });
    els.forEach((el) => io.observe(el));
  }

  // Official token card: live market data from our own token API.
  (async function qeyCard() {
    const Q = window.QD.QEY; if (!document.getElementById("qey")) return;
    document.getElementById("qey-chart").href = Q.dexscreener;
    document.getElementById("qey-scan").href = Q.scanUrl;
    const fmt = (n) => n == null ? "–" : "$" + (n >= 1e9 ? (n / 1e9).toFixed(2) + "B" : n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "K" : n.toFixed(2));
    const price = (p) => p == null ? "" : "$" + (p >= 0.01 ? p.toFixed(4) : p.toPrecision(3));
    const API = location.protocol.startsWith("http") ? "/api/token" : "https://www.qeyhole.xyz/api/token";
    try {
      const r = await fetch(`${API}?address=${Q.address}&network=${Q.network}`);
      if (!(r.headers.get("content-type") || "").includes("json")) return;
      const d = await r.json(); const m = d.market || {};
      document.getElementById("qey-mcap").textContent = fmt(m.marketCap ?? m.fdv);
      document.getElementById("qey-liq").textContent = fmt(m.liquidityUsd);
      document.getElementById("qey-vol").textContent = fmt(m.volume24h);
      if (d.token && d.token.totalSupply) document.getElementById("qey-supply").textContent = d.token.totalSupply;
      if (m.priceUsd != null) {
        const ch = m.change24h;
        document.getElementById("qey-price").innerHTML = `${price(m.priceUsd)}${ch != null ? ` <small class="${ch >= 0 ? "up" : "down"}">${ch >= 0 ? "+" : ""}${ch.toFixed(2)}%</small>` : ""}`;
      }
    } catch (e) { /* keep placeholders */ }
  })();
})();
