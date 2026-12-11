// GET /api/token?address=<contract>&network=<auto|robinhood|elysium|base|bsc|solana>
"use strict";
const { scanToken } = require("../lib/token-scan.js");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");
  const url = new URL(req.url, "http://localhost");
  const address = url.searchParams.get("address");
  const network = url.searchParams.get("network") || "auto";
  try {
    const out = await scanToken(address, network);
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=120");
    res.statusCode = 200;
    res.end(JSON.stringify(out));
  } catch (e) {
    res.statusCode = e.status || 500;
    res.end(JSON.stringify({ error: e.status ? e.message : "Scan failed. Please try again." }));
  }
};
