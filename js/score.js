// Quantum Door readiness score. Shared by the Scan page (browser) and the MCP server (Node).
(function (root) {
  "use strict";

  const EXPOSURE_PTS = { pq: 30, depends: 15, "after-spend": 10, always: 0 };
  const STAGE_PTS = { None: 0, Research: 7.5, Proposal: 15, Testnet: 22.5, Mainnet: 30 };
  const USABLE_PTS = { Yes: 25, "Experimental only": 10, No: 0 };
  const EXPOSURE_LABEL = { always: "Always", "after-spend": "After first spend", depends: "Depends on address type", pq: "Post-quantum keys" };

  const PARTS = [
    { key: "exposure", label: "Key exposure", max: 30 },
    { key: "stage", label: "Post-quantum stage", max: 30 },
    { key: "usable", label: "Usable today", max: 25 },
    { key: "rotation", label: "Key rotation", max: 15 },
  ];

  function grade(score) {
    if (score >= 80) return "Ready";
    if (score >= 50) return "Preparing";
    if (score >= 25) return "Exposed";
    return "Vulnerable";
  }

  function scoreChain(c) {
    const parts = {
      exposure: EXPOSURE_PTS[c.exposure] ?? 0,
      stage: STAGE_PTS[c.stage] ?? 0,
      usable: USABLE_PTS[c.usable] ?? 0,
      rotation: c.rotation ? 15 : 0,
    };
    const score = Math.round(parts.exposure + parts.stage + parts.usable + parts.rotation);
    return { score, grade: grade(score), parts };
  }

  function scanAll(chains) {
    const rows = chains
      .map((c) => ({ ...c, ...scoreChain(c) }))
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      .map((c, i) => ({ ...c, rank: i + 1 }));
    const avg = rows.length ? Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length) : 0;
    const byGrade = { Ready: 0, Preparing: 0, Exposed: 0, Vulnerable: 0 };
    rows.forEach((r) => byGrade[r.grade]++);
    return { rows, summary: { chains: rows.length, averageScore: avg, averageGrade: grade(avg), byGrade } };
  }

  function findChain(chains, query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return null;
    return chains.find((c) => c.id === q || c.ticker.toLowerCase() === q || c.name.toLowerCase() === q)
      || chains.find((c) => c.name.toLowerCase().includes(q)) || null;
  }

  const api = { PARTS, EXPOSURE_LABEL, grade, scoreChain, scanAll, findChain };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.QD_SCORE = api;
})(typeof window !== "undefined" ? window : globalThis);
