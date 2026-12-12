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
})();
