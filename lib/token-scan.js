// Token scanner: market data, security checks and quantum exposure for one token contract.
// Used by /api/token and by the MCP tool scan_token. Requires global fetch (Node 18+).
"use strict";

const NETWORKS = require("./networks.js");
const CHAINS = require("../data/chains.js");
const S = require("../js/score.js");

const TIMEOUT_MS = 7000;
const ZERO = "0x0000000000000000000000000000000000000000";
const DEAD = new Set([ZERO, "0x000000000000000000000000000000000000dead"]);
const EVM_RE = /^0x[0-9a-fA-F]{40}$/;
const SOL_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

// ---------- small utils ----------
async function fetchJson(url, opts = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), opts.timeout || TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal, headers: { accept: "application/json", ...(opts.headers || {}) } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}
async function rpc(urls, method, params) {
  let lastErr;
  for (const url of urls) {
    try {
      const r = await fetchJson(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
      if (r.error) throw new Error(r.error.message || "RPC error");
      return r.result;
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}
const settle = (p) => p.then((v) => ({ ok: true, v }), (e) => ({ ok: false, e: e.message || String(e) }));
const num = (v) => (v === undefined || v === null || v === "" ? null : Number(v));
const flag = (v) => (v === "1" || v === 1 || v === true ? true : v === "0" || v === 0 || v === false ? false : null);

// ---------- ABI helpers ----------
function decodeString(hex) {
  if (!hex || hex === "0x") return null;
  const h = hex.slice(2);
  try {
    if (h.length >= 128) {
      const len = parseInt(h.slice(64, 128), 16);
      if (len > 0 && len < 200) return Buffer.from(h.slice(128, 128 + len * 2), "hex").toString("utf8").replace(/\0/g, "");
    }
    return Buffer.from(h.slice(0, 64), "hex").toString("utf8").replace(/\0/g, "").trim() || null; // bytes32 fallback
  } catch { return null; }
}
const decodeUint = (hex) => (hex && hex !== "0x" ? BigInt(hex.slice(0, 66)) : null);
const decodeAddress = (hex) => (hex && hex.length >= 66 ? "0x" + hex.slice(26, 66).toLowerCase() : null);
function formatUnits(big, decimals) {
  if (big === null || decimals === null) return null;
  const d = BigInt(10) ** BigInt(decimals);
  const whole = big / d;
  const frac = (big % d).toString().padStart(decimals, "0").slice(0, 4).replace(/0+$/, "");
  return whole.toLocaleString("en-US") + (frac ? "." + frac : "");
}

// ---------- detection ----------
async function detectNetworks(address) {
  if (SOL_RE.test(address) && !address.startsWith("0x")) return ["solana"];
  if (!EVM_RE.test(address)) return [];
  const evm = Object.values(NETWORKS).filter((n) => n.kind === "evm");
  const res = await Promise.all(evm.map((n) => settle(rpc(n.rpc, "eth_getCode", [address, "latest"]))));
  return evm.filter((n, i) => res[i].ok && res[i].v && res[i].v !== "0x").map((n) => n.id);
}

// ---------- sources ----------
async function dexscreener(net, address) {
  const pairs = await fetchJson(`https://api.dexscreener.com/tokens/v1/${net.dexscreener}/${address}`);
  if (!Array.isArray(pairs) || !pairs.length) return null;
  pairs.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
  const p = pairs[0];
  const lower = address.toLowerCase();
  const tok = p.baseToken?.address?.toLowerCase() === lower ? p.baseToken : p.quoteToken;
  return {
    name: tok?.name || null, symbol: tok?.symbol || null,
    priceUsd: num(p.priceUsd), change24h: num(p.priceChange?.h24), change1h: num(p.priceChange?.h1),
    liquidityUsd: pairs.reduce((s, x) => s + (x.liquidity?.usd || 0), 0),
    volume24h: pairs.reduce((s, x) => s + (x.volume?.h24 || 0), 0),
    txns24h: p.txns?.h24 || null,
    fdv: num(p.fdv), marketCap: num(p.marketCap),
    pairCount: pairs.length, topDex: p.dexId, pairUrl: p.url, pairCreatedAt: p.pairCreatedAt || null,
    imageUrl: p.info?.imageUrl || null,
    websites: (p.info?.websites || []).map((w) => w.url).slice(0, 3),
    socials: (p.info?.socials || []).map((s) => ({ type: s.type, url: s.url })).slice(0, 4),
  };
}

async function evmOnchain(net, address) {
  const call = (data) => settle(rpc(net.rpc, "eth_call", [{ to: address, data }, "latest"]));
  const [code, name, symbol, decimals, supply, owner] = await Promise.all([
    settle(rpc(net.rpc, "eth_getCode", [address, "latest"])),
    call("0x06fdde03"), call("0x95d89b41"), call("0x313ce567"), call("0x18160ddd"), call("0x8da5cb5b"),
  ]);
  if (!code.ok) throw new Error("RPC unreachable: " + code.e);
  if (!code.v || code.v === "0x") return { isContract: false };
  const dec = decimals.ok && decimals.v !== "0x" ? Number(decodeUint(decimals.v)) : null;
  const sup = supply.ok ? decodeUint(supply.v) : null;
  const out = {
    isContract: true,
    name: name.ok ? decodeString(name.v) : null,
    symbol: symbol.ok ? decodeString(symbol.v) : null,
    decimals: dec,
    totalSupply: sup !== null && dec !== null ? formatUnits(sup, dec) : null,
    owner: owner.ok ? decodeAddress(owner.v) : undefined, // undefined = no owner() function
  };
  if (out.owner && !DEAD.has(out.owner)) out.ownerInfo = await evmAccount(net, out.owner);
  return out;
}

async function evmAccount(net, addr) {
  const [code, nonce] = await Promise.all([
    settle(rpc(net.rpc, "eth_getCode", [addr, "latest"])),
    settle(rpc(net.rpc, "eth_getTransactionCount", [addr, "latest"])),
  ]);
  return {
    isContract: code.ok ? !!code.v && code.v !== "0x" : null,
    txCount: nonce.ok ? parseInt(nonce.v, 16) : null,
  };
}

async function solanaOnchain(net, address) {
  const r = await rpc(net.rpc, "getAccountInfo", [address, { encoding: "jsonParsed" }]);
  const info = r?.value?.data?.parsed;
  if (!info || info.type !== "mint") return { isMint: false };
  const i = info.info;
  return {
    isMint: true,
    program: r.value.owner === "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb" ? "Token-2022" : "SPL Token",
    decimals: i.decimals,
    totalSupply: formatUnits(BigInt(i.supply), i.decimals),
    mintAuthority: i.mintAuthority || null,
    freezeAuthority: i.freezeAuthority || null,
  };
}

async function goplusEvm(net, address) {
  const r = await fetchJson(`https://api.gopluslabs.io/api/v1/token_security/${net.goplus}?contract_addresses=${address}`);
  if (r.code !== 1 || !r.result) throw new Error(r.message || "GoPlus error");
  return r.result[address.toLowerCase()] || null;
}
async function goplusSolana(address) {
  const r = await fetchJson(`https://api.gopluslabs.io/api/v1/solana/token_security?contract_addresses=${address}`);
  if (r.code !== 1 || !r.result) throw new Error(r.message || "GoPlus error");
  return r.result[address] || null;
}
async function honeypot(net, address) {
  return fetchJson(`https://api.honeypot.is/v2/IsHoneypot?address=${address}&chainID=${net.honeypot}`);
}
async function rugcheck(address) {
  return fetchJson(`https://api.rugcheck.xyz/v1/tokens/${address}/report/summary`);
}

// ---------- assembling ----------
function check(list, label, status, detail) { list.push({ label, status, detail }); }

function evmSecurity(gp, hp, onchain, net) {
  const checks = [];
  if (gp) {
    const yes = (k) => flag(gp[k]) === true;
    check(checks, "Contract verified", flag(gp.is_open_source) === false ? "danger" : flag(gp.is_open_source) ? "ok" : "unknown", flag(gp.is_open_source) === false ? "Source code not verified" : "Source code is public");
    if (flag(gp.is_honeypot) !== null) check(checks, "Honeypot", yes("is_honeypot") ? "danger" : "ok", yes("is_honeypot") ? "Tokens cannot be sold" : "No honeypot detected");
    const bt = num(gp.buy_tax), st = num(gp.sell_tax);
    if (bt !== null || st !== null) {
      const worst = Math.max(bt || 0, st || 0);
      check(checks, "Buy / sell tax", worst > 0.1 ? "danger" : worst > 0.03 ? "warn" : "ok", `${bt !== null ? (bt * 100).toFixed(1) : "?"}% / ${st !== null ? (st * 100).toFixed(1) : "?"}%`);
    }
    check(checks, "Mintable", yes("is_mintable") ? "warn" : "ok", yes("is_mintable") ? "Owner can mint new tokens" : "Supply cannot be increased");
    check(checks, "Proxy / upgradeable", yes("is_proxy") ? "warn" : "ok", yes("is_proxy") ? "Logic can be replaced by an admin" : "Not a proxy");
    if (yes("hidden_owner")) check(checks, "Hidden owner", "danger", "Contract has a hidden owner");
    if (yes("can_take_back_ownership")) check(checks, "Reclaim ownership", "danger", "Ownership can be taken back after renounce");
    if (yes("transfer_pausable")) check(checks, "Pausable transfers", "warn", "Owner can pause trading");
    if (yes("is_blacklisted")) check(checks, "Blacklist", "warn", "Owner can block addresses");
    if (yes("slippage_modifiable")) check(checks, "Tax modifiable", "warn", "Owner can change taxes");
    if (yes("cannot_sell_all")) check(checks, "Sell limit", "warn", "Holders cannot sell their full balance");
    if (yes("selfdestruct")) check(checks, "Self-destruct", "danger", "Contract can self-destruct");
    if (yes("external_call")) check(checks, "External calls", "warn", "Contract calls external contracts");
    const lpLocked = (gp.lp_holders || []).filter((h) => flag(h.is_locked)).reduce((s, h) => s + Number(h.percent || 0), 0);
    if ((gp.lp_holders || []).length) check(checks, "LP locked", lpLocked > 0.9 ? "ok" : "warn", `${(lpLocked * 100).toFixed(1)}% of LP locked or burned`);
  }
  if (hp && hp.honeypotResult) {
    const sim = hp.simulationResult || {};
    check(checks, "Sell simulation (Honeypot.is)", hp.honeypotResult.isHoneypot ? "danger" : "ok",
      hp.honeypotResult.isHoneypot ? (hp.honeypotResult.honeypotReason || "Sell failed in simulation") : `Buy ${num(sim.buyTax)?.toFixed(1) ?? "?"}% · Sell ${num(sim.sellTax)?.toFixed(1) ?? "?"}% tax`);
  }
  if (!gp && onchain?.isContract) {
    check(checks, "Automated security scan", "unknown", `Not available for ${net.name}; on-chain checks only`);
  }
  return checks;
}

function solanaSecurity(gp, rc, onchain) {
  const checks = [];
  if (onchain?.isMint) {
    check(checks, "Mint authority", onchain.mintAuthority ? "warn" : "ok", onchain.mintAuthority ? "Supply can still be increased" : "Revoked: fixed supply");
    check(checks, "Freeze authority", onchain.freezeAuthority ? "danger" : "ok", onchain.freezeAuthority ? "Holder accounts can be frozen" : "Revoked");
    check(checks, "Token program", onchain.program === "Token-2022" ? "warn" : "ok", onchain.program === "Token-2022" ? "Token-2022: check extensions" : "Standard SPL Token");
  }
  if (gp) {
    if (gp.metadata_mutable) check(checks, "Metadata mutable", gp.metadata_mutable.status === "1" ? "warn" : "ok", gp.metadata_mutable.status === "1" ? "Name/logo can be changed" : "Metadata locked");
    if (gp.closable?.status === "1") check(checks, "Closable", "danger", "Token accounts can be closed by authority");
    if (gp.balance_mutable_authority?.status === "1") check(checks, "Balance mutable", "danger", "Authority can change balances");
    if (gp.transfer_fee && Object.keys(gp.transfer_fee).length) check(checks, "Transfer fee", "warn", "Token charges a transfer fee");
    if (gp.non_transferable === "1") check(checks, "Non-transferable", "danger", "Token cannot be transferred");
  }
  if (rc) {
    const sc = num(rc.score_normalised);
    if (sc !== null) check(checks, "RugCheck score", sc >= 50 ? "danger" : sc >= 20 ? "warn" : "ok", `${sc}/100 (lower is safer)`);
    if (rc.lpLockedPct !== undefined) check(checks, "LP locked", rc.lpLockedPct > 90 ? "ok" : "warn", `${Number(rc.lpLockedPct).toFixed(1)}% locked`);
    (rc.risks || []).slice(0, 5).forEach((r) => check(checks, r.name, r.level === "danger" ? "danger" : "warn", r.description || r.value || ""));
  }
  return checks;
}

function networkQuantum(net) {
  const c = CHAINS.find((x) => x.id === (net.dataId || net.id));
  if (!c) return null;
  const s = S.scoreChain(c);
  return { score: s.score, grade: s.grade, signsWith: c.curves.join(", ") + " · " + c.schemes.join(", "), stage: c.stage, stageNote: c.stageNote, keyExposure: S.EXPOSURE_LABEL[c.exposure] };
}

function evmQuantum(net, onchain, gp) {
  const checks = [];
  const nq = networkQuantum(net);
  check(checks, "Network signatures", "danger", `${nq ? nq.signsWith : "secp256k1 · ECDSA"}: breakable by Shor's algorithm`);
  let admin = { type: "unknown", address: null };
  const owner = onchain?.owner;
  if (owner === undefined) {
    const gpOwner = gp?.owner_address;
    if (gpOwner) admin = { type: DEAD.has(gpOwner.toLowerCase()) ? "renounced" : "eoa-unknown", address: gpOwner };
    else admin = { type: "none", address: null };
  } else if (owner === null || DEAD.has(owner)) admin = { type: "renounced", address: owner };
  else if (onchain.ownerInfo?.isContract) admin = { type: "contract", address: owner };
  else admin = { type: onchain.ownerInfo?.txCount > 0 ? "eoa-exposed" : "eoa-hidden", address: owner, txCount: onchain.ownerInfo?.txCount ?? null };

  const A = {
    renounced: ["ok", "Ownership renounced: there is no admin key for a quantum attacker to steal"],
    none: ["ok", "No owner() function found: no single admin key detected"],
    contract: ["warn", "Owner is a contract (multisig or timelock): safety depends on its signers' keys"],
    "eoa-exposed": ["danger", `Owner wallet has sent ${admin.txCount} transaction(s), so its public key is on-chain. A quantum attacker could derive its private key and take admin control`],
    "eoa-hidden": ["warn", "Owner wallet has never signed a transaction, so its public key is still hidden. It becomes exposed on first use"],
    "eoa-unknown": ["warn", "Owner address reported by GoPlus; key exposure could not be checked"],
    unknown: ["unknown", "Could not determine the admin key"],
  }[admin.type];
  check(checks, "Admin key", A[0], A[1]);
  if (flag(gp?.is_proxy)) check(checks, "Upgrade key", "warn", "Proxy contract: whoever holds the upgrade key can replace the code, a prime quantum target");
  check(checks, "Holder keys", "warn", "Holders' public keys are exposed once they send a transaction from their wallet");
  return { network: nq, admin, checks, level: level(checks) };
}

function solanaQuantum(net, onchain) {
  const checks = [];
  const nq = networkQuantum(net);
  check(checks, "Network signatures", "danger", `${nq ? nq.signsWith : "Ed25519"}: breakable by Shor's algorithm`);
  const auths = [];
  if (onchain?.mintAuthority) auths.push(["Mint authority", onchain.mintAuthority]);
  if (onchain?.freezeAuthority) auths.push(["Freeze authority", onchain.freezeAuthority]);
  if (!onchain?.isMint) check(checks, "Admin keys", "unknown", "Mint account could not be read");
  else if (!auths.length) check(checks, "Admin keys", "ok", "Mint and freeze authorities revoked: no admin key to steal");
  else auths.forEach(([l, a]) => check(checks, l, "danger", `Held by ${a.slice(0, 4)}…${a.slice(-4)}. On Solana the address is the public key, so a quantum attacker could derive it`));
  check(checks, "Holder keys", "danger", "Every Solana wallet address is its public key, so all holders are exposed");
  const admin = auths.length ? { type: "exposed", address: auths[0][1], authorities: auths.map(([l, a]) => ({ role: l, address: a })) } : { type: onchain?.isMint ? "renounced" : "unknown", address: null };
  return { network: nq, admin, checks, level: level(checks) };
}

function level(checks) {
  const d = checks.filter((c) => c.status === "danger").length;
  const adminDanger = checks.some((c) => /Admin key|authority|Upgrade key/i.test(c.label) && c.status === "danger");
  return adminDanger || d >= 3 ? "High" : d >= 1 || checks.some((c) => c.status === "warn") ? "Medium" : "Low";
}

async function scanToken(addressRaw, networkId) {
  const address = String(addressRaw || "").trim();
  if (!EVM_RE.test(address) && !SOL_RE.test(address)) {
    const err = new Error("That does not look like a token contract address (expected 0x… for EVM or a base58 Solana mint)."); err.status = 400; throw err;
  }
  let candidates = networkId && networkId !== "auto" ? [networkId] : await detectNetworks(address);
  if (networkId && networkId !== "auto" && !NETWORKS[networkId]) { const e = new Error(`Unsupported network "${networkId}". Use: ${Object.keys(NETWORKS).join(", ")}.`); e.status = 400; throw e; }
  if (networkId && networkId !== "auto") {
    const n = NETWORKS[networkId];
    if ((n.kind === "solana") !== !address.startsWith("0x")) { const e = new Error(`That address format does not match ${n.name}.`); e.status = 400; throw e; }
  }
  if (!candidates.length) { const e = new Error("No contract found at this address on Robinhood Chain, Elysium, Base, BSC or Solana."); e.status = 404; throw e; }

  // If several EVM networks have code at this address, prefer the one with trading pairs.
  let chosen = candidates[0];
  if (candidates.length > 1) {
    const ds = await Promise.all(candidates.map((id) => settle(dexscreener(NETWORKS[id], address))));
    const idx = ds.findIndex((r) => r.ok && r.v);
    if (idx > 0) chosen = candidates[idx];
  }
  const net = NETWORKS[chosen];
  const errors = [];
  const sources = [];
  let result;

  if (net.kind === "evm") {
    const [ds, oc, gp, hp] = await Promise.all([
      settle(dexscreener(net, address)), settle(evmOnchain(net, address)),
      net.goplus ? settle(goplusEvm(net, address)) : Promise.resolve({ ok: true, v: null }),
      net.honeypot ? settle(honeypot(net, address)) : Promise.resolve({ ok: true, v: null }),
    ]);
    [["DexScreener", ds], ["RPC", oc], ["GoPlus", gp], ["Honeypot.is", hp]].forEach(([n, r]) => { if (!r.ok) errors.push(`${n}: ${r.e}`); else if (r.v) sources.push(n); });
    const onchain = oc.ok ? oc.v : null;
    if (onchain && !onchain.isContract) { const e = new Error(`No contract at this address on ${net.name}.`); e.status = 404; throw e; }
    const g = gp.ok ? gp.v : null;
    const market = ds.ok ? ds.v : null;
    result = {
      token: {
        address, name: onchain?.name || market?.name || g?.token_name || null, symbol: onchain?.symbol || market?.symbol || g?.token_symbol || null,
        decimals: onchain?.decimals ?? null, totalSupply: onchain?.totalSupply || null, imageUrl: market?.imageUrl || null,
        creator: g?.creator_address || null,
      },
      holders: g ? { count: num(g.holder_count) || null, top10Pct: (g.holders || []).slice(0, 10).reduce((s, h) => s + Number(h.percent || 0), 0) * 100 } : null,
      market,
      security: evmSecurity(g, hp.ok ? hp.v : null, onchain, net),
      quantum: evmQuantum(net, onchain, g),
    };
  } else {
    const [ds, oc, gp, rc] = await Promise.all([settle(dexscreener(net, address)), settle(solanaOnchain(net, address)), settle(goplusSolana(address)), settle(rugcheck(address))]);
    [["DexScreener", ds], ["RPC", oc], ["GoPlus", gp], ["RugCheck", rc]].forEach(([n, r]) => { if (!r.ok) errors.push(`${n}: ${r.e}`); else if (r.v) sources.push(n); });
    const onchain = oc.ok ? oc.v : null;
    if (onchain && !onchain.isMint && !(ds.ok && ds.v)) { const e = new Error("This Solana address is not a token mint."); e.status = 404; throw e; }
    const g = gp.ok ? gp.v : null;
    const market = ds.ok ? ds.v : null;
    result = {
      token: {
        address, name: market?.name || g?.metadata?.name || null, symbol: market?.symbol || g?.metadata?.symbol || null,
        decimals: onchain?.decimals ?? null, totalSupply: onchain?.totalSupply || null, imageUrl: market?.imageUrl || null, program: onchain?.program || null,
      },
      holders: g ? { count: num(g.holder_count) || null, top10Pct: (g.holders || []).slice(0, 10).reduce((s, h) => s + Number(h.percent || 0), 0) * 100 } : null,
      market,
      security: solanaSecurity(g, rc.ok ? rc.v : null, onchain),
      quantum: solanaQuantum(net, onchain),
    };
  }

  const sec = result.security;
  result.securityLevel = sec.some((c) => c.status === "danger") ? "High risk" : sec.some((c) => c.status === "warn") ? "Caution" : sec.length ? "Looks OK" : "Unknown";
  return {
    network: { id: net.id, name: net.name, chainId: net.chainId || null, explorerUrl: net.explorer ? net.explorer + address : null },
    alsoFoundOn: candidates.filter((c) => c !== chosen).map((id) => ({ id, name: NETWORKS[id].name })),
    ...result,
    sources, errors, scannedAt: new Date().toISOString(),
  };
}

module.exports = { scanToken, NETWORKS };
