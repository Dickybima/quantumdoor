// Quantum Door MCP server (Model Context Protocol, Streamable HTTP, stateless).
// Deployed as a Vercel serverless function at /api/mcp.
"use strict";

const CHAINS = require("../data/chains.js");
const BTC = require("../data/btc-exposure.js");
const S = require("../js/score.js");
const { scanToken } = require("../lib/token-scan.js");

const SERVER_INFO = { name: "quantum-door", title: "Quantum Door", version: "1.0.0" };
const SUPPORTED_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const GRADES = ["Ready", "Preparing", "Exposed", "Vulnerable"];

const TOOLS = [
  {
    name: "scan_all_networks",
    title: "Scan all networks",
    description: "Score every blockchain network listed on Quantum Door for quantum readiness (0-100) and rank them. Returns a summary by grade and one entry per network.",
    inputSchema: {
      type: "object",
      properties: { grade: { type: "string", enum: GRADES, description: "Only return networks with this grade." } },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "get_network_score",
    title: "Get network score",
    description: "Quantum readiness score, grade, point breakdown and details (signature scheme, key exposure, key rotation, post-quantum stage and scheme) for one network.",
    inputSchema: {
      type: "object",
      properties: { network: { type: "string", description: "Network name, id or ticker, e.g. \"Bitcoin\", \"solana\" or \"ETH\"." } },
      required: ["network"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "list_networks",
    title: "List networks",
    description: "List every network tracked by Quantum Door with its id, ticker, score and grade.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "scan_token",
    title: "Scan token",
    description: "Scan a token contract address on Robinhood Chain, Elysium, Base, Solana or BSC: market data (price, liquidity, volume), contract security checks (honeypot, taxes, mint/freeze authority, LP lock) and quantum exposure (whether the admin key's public key is already on-chain).",
    inputSchema: {
      type: "object",
      properties: {
        address: { type: "string", description: "Token contract address: 0x… for EVM networks, base58 mint address for Solana." },
        network: { type: "string", enum: ["auto", "robinhood", "elysium", "base", "solana", "bsc"], description: "Network to scan. Defaults to auto-detect." },
      },
      required: ["address"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "get_btc_exposure",
    title: "Bitcoin exposed supply",
    description: "Share and USD value of bitcoin supply whose public keys are already exposed on-chain, broken down by exposure type.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

const METHODOLOGY = "Score = key exposure (30) + post-quantum stage (30) + usable today (25) + key rotation (15). Grades: Ready 80+, Preparing 50-79, Exposed 25-49, Vulnerable <25.";

function brief(c) {
  return { rank: c.rank, id: c.id, name: c.name, ticker: c.ticker, score: c.score, grade: c.grade };
}
function detail(c) {
  return {
    ...brief(c),
    breakdown: Object.fromEntries(S.PARTS.map((p) => [p.key, { points: c.parts[p.key], max: p.max, label: p.label }])),
    signsWith: { curves: c.curves, schemes: c.schemes },
    keyExposure: { level: S.EXPOSURE_LABEL[c.exposure], note: c.exposureNote },
    keyRotation: c.rotation,
    postQuantum: { stage: c.stage, stageNote: c.stageNote, families: c.families, schemes: c.pqSchemes, usableToday: c.usable },
    notes: c.notes,
  };
}

async function callTool(name, args) {
  args = args || {};
  const { rows, summary } = S.scanAll(CHAINS);
  switch (name) {
    case "scan_all_networks": {
      if (args.grade && !GRADES.includes(args.grade)) throw toolError(`Unknown grade "${args.grade}". Use one of: ${GRADES.join(", ")}.`);
      const list = args.grade ? rows.filter((r) => r.grade === args.grade) : rows;
      return { summary, methodology: METHODOLOGY, networks: list.map((r) => ({ ...brief(r), stage: r.stage, keyExposure: S.EXPOSURE_LABEL[r.exposure], usableToday: r.usable })) };
    }
    case "get_network_score": {
      const found = S.findChain(rows, args.network);
      if (!found) throw toolError(`No network matches "${args.network}". Known networks: ${rows.map((r) => r.name).join(", ")}.`);
      return { network: detail(found), methodology: METHODOLOGY };
    }
    case "list_networks":
      return { count: rows.length, networks: rows.map(brief) };
    case "scan_token":
      try { return await scanToken(args.address, args.network || "auto"); }
      catch (e) { if (e.status) throw toolError(e.message); throw e; }
    case "get_btc_exposure":
      return { asOf: BTC.asOf, source: BTC.source, exposedSharePct: BTC.pct, exposedUsd: BTC.usd, change30dPp: BTC.change30dPp, breakdown: BTC.breakdown };
    default:
      return null;
  }
}

class ToolError extends Error {}
const toolError = (msg) => new ToolError(msg);

async function handleMessage(msg) {
  const isRequest = msg && typeof msg === "object" && msg.jsonrpc === "2.0" && typeof msg.method === "string";
  if (!isRequest) return { jsonrpc: "2.0", id: msg && msg.id !== undefined ? msg.id : null, error: { code: -32600, message: "Invalid Request" } };
  const hasId = msg.id !== undefined && msg.id !== null;
  if (!hasId) return null; // notification (e.g. notifications/initialized): nothing to send back

  const ok = (result) => ({ jsonrpc: "2.0", id: msg.id, result });
  const fail = (code, message) => ({ jsonrpc: "2.0", id: msg.id, error: { code, message } });
  const params = msg.params || {};

  switch (msg.method) {
    case "initialize": {
      const asked = params.protocolVersion;
      return ok({
        protocolVersion: SUPPORTED_VERSIONS.includes(asked) ? asked : SUPPORTED_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: "Quantum Door scores blockchain networks on readiness for quantum computers. Use scan_all_networks for rankings, get_network_score for one network and scan_token to check a token contract. " + METHODOLOGY,
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === params.name);
      if (!tool) return fail(-32602, `Unknown tool: ${params.name}`);
      try {
        const data = await callTool(params.name, params.arguments);
        return ok({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: data });
      } catch (e) {
        if (e instanceof ToolError) return ok({ content: [{ type: "text", text: e.message }], isError: true });
        throw e;
      }
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

async function readBody(req) {
  if (req.body !== undefined && req.body !== null && req.body !== "") {
    return typeof req.body === "string" ? JSON.parse(req.body) : Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString("utf8")) : req.body;
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "null");
}

function send(res, status, body) {
  res.statusCode = status;
  if (body === undefined) return res.end();
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version");

  if (req.method === "OPTIONS") return send(res, 204);
  if (req.method === "GET") {
    // No server-initiated stream in this stateless server.
    res.setHeader("Allow", "POST, OPTIONS");
    return send(res, 405, { jsonrpc: "2.0", id: null, error: { code: -32000, message: "Use POST for MCP requests. Quantum Door MCP server: " + TOOLS.map((t) => t.name).join(", ") } });
  }
  if (req.method !== "POST") return send(res, 405, { jsonrpc: "2.0", id: null, error: { code: -32000, message: "Method not allowed" } });

  let payload;
  try { payload = await readBody(req); } catch { return send(res, 400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }); }

  try {
    if (Array.isArray(payload)) {
      const out = (await Promise.all(payload.map(handleMessage))).filter(Boolean);
      return out.length ? send(res, 200, out) : send(res, 202);
    }
    const out = await handleMessage(payload);
    return out ? send(res, 200, out) : send(res, 202);
  } catch (e) {
    return send(res, 500, { jsonrpc: "2.0", id: payload && payload.id !== undefined ? payload.id : null, error: { code: -32603, message: "Internal error" } });
  }
};

module.exports.handleMessage = handleMessage;
