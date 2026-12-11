// Bitcoin supply whose public key is already visible on-chain.
//
// snapshot: figures shown on DefiLlama's Quantum Readiness page as of 2026-12-09.
// history : APPROXIMATE yearly-ish points read off DefiLlama's public chart by eye.
//           They show the shape of the curve only. Replace them with real UTXO-set
//           analysis before quoting any individual point.
(typeof window !== "undefined" ? window : globalThis).QD_BTC = {
  asOf: "2026-12-09",
  source: { name: "DefiLlama Quantum Readiness", url: "https://defillama.com/quantum-readiness" },
  pct: 34,
  usd: 322.551e9,
  change30dPp: -1.66,
  breakdown: [
    { type: "Reused addresses", pct: 24.6, usd: 233.686e9, note: "Address has spent before, so its public key is in a past transaction." },
    { type: "P2PK", pct: 8.4, usd: 79.871e9, note: "Pay-to-public-key outputs, mostly early mined coins: the key is in the output itself." },
    { type: "Taproot", pct: 0.9, usd: 8.867e9, note: "P2TR outputs commit to a tweaked public key directly." },
    { type: "Other", pct: 0.05, usd: 0.12661e9, note: "Bare multisig and other script types that reveal keys." }
  ],
  historyApprox: [
    ["2009-01", 97], ["2009-07", 96], ["2010-01", 90], ["2010-05", 85], ["2010-09", 72],
    ["2011-03", 55], ["2011-07", 43], ["2012-01", 41], ["2012-06", 46], ["2012-12", 43],
    ["2013-12", 40], ["2015-01", 37], ["2016-01", 37], ["2016-12", 36], ["2018-01", 34],
    ["2019-07", 34], ["2021-01", 31], ["2022-02", 32], ["2024-01", 31], ["2025-08", 33],
    ["2026-12", 34]
  ]
};
if (typeof module !== "undefined") module.exports = globalThis.QD_BTC || window.QD_BTC;
