(function () {
  "use strict";
  const { esc, avatar, GRADE_COLOR } = window.QD;
  const S = window.QD_SCORE;
  const { rows, summary } = S.scanAll(window.QD_CHAINS);
  const btc = window.QD_BTC;

  const stats = [
    [summary.chains, "networks tracked"],
    [`${summary.averageScore}<small>/100</small>`, "average readiness score"],
    [summary.byGrade.Ready, "networks graded Ready"],
    [`${btc.pct}%`, "of bitcoin supply has an exposed public key"],
  ];
  document.getElementById("home-stats").innerHTML = stats
    .map(([v, l]) => `<div class="hstat"><div class="v">${v}</div><div class="l">${l}</div></div>`).join("");

  const desc = {
    exposure: "Are public keys hidden until spent, always visible, or already post-quantum?",
    stage: "Research → Proposal → Testnet → Mainnet.",
    usable: "Can an ordinary user hold funds under a PQ key on mainnet now?",
    rotation: "Can an account swap its key without moving funds?",
  };
  document.getElementById("score-parts").innerHTML = S.PARTS.map((p) => `
    <div class="sp"><div class="sp-head"><b>${p.label}</b><span>up to ${p.max} pts</span></div>
    <div class="sp-bar"><span style="width:${p.max / 30 * 100}%"></span></div>
    <p>${desc[p.key]}</p></div>`).join("");

  document.getElementById("top-list").innerHTML = rows.slice(0, 6).map((c) => `
    <li><span class="chain">${avatar(c)}${esc(c.name)}</span>
      <span class="tl-score" style="color:${GRADE_COLOR[c.grade]}">${c.score}</span>
      <span class="pill g-${c.grade.toLowerCase()}">${c.grade}</span></li>`).join("");
})();
