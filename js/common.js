// Shared browser helpers for every Qeyhole page.
(function () {
  "use strict";
  const LOGOS = new Set(["bitcoin", "ethereum", "solana", "algorand", "qrl", "starknet", "cardano", "sui", "aptos", "near", "polkadot", "cosmos", "xrpl", "bnb", "tron", "avalanche", "hedera", "litecoin", "dogecoin", "monero", "zcash", "base", "robinhood", "elysium"]);
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const initials = (c) => `<span class="avatar" style="background:#3f3f46">${esc((c.ticker || c.name).slice(0, 3).toUpperCase())}</span>`;
  const avatar = (c) => (c.logo || LOGOS.has(c.id))
    ? `<img class="avatar" src="${esc(c.logo || `assets/logos/${c.id}.png`)}" alt="" loading="lazy" onerror="this.outerHTML=this.dataset.fallback" data-fallback="${esc(initials(c))}">`
    : initials(c);
  const GRADE_COLOR = { Ready: "var(--green)", Preparing: "var(--amber)", Exposed: "var(--orange)", Vulnerable: "var(--red)" };

  // Official Qeyhole token.
  const QEY = {
    symbol: "QEYH0LE", name: "Qeyhole", network: "robinhood", networkName: "Robinhood Chain",
    address: "0xd2118256ce7b52da62558010240c21f1406dc2bf",
    dexscreener: "https://dexscreener.com/robinhood/0x3b98d2dc316f0e490e20ba7e4ac669f0508614e2c772d923011c6656922b74d7",
  };
  QEY.scanUrl = `scan.html?ca=${QEY.address}&network=${QEY.network}`;
  const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
  const copy = async (btn, text) => {
    const old = btn.textContent;
    try { await navigator.clipboard.writeText(text); btn.textContent = "Copied"; } catch { btn.textContent = "Failed"; }
    setTimeout(() => (btn.textContent = old), 1400);
  };

  window.QD = { esc, avatar, GRADE_COLOR, QEY, short, copy };

  // Highlight the current page in the nav and fill the footer year.
  document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.dataset.page;
    document.querySelectorAll("nav a[data-page]").forEach((a) => a.classList.toggle("active", a.dataset.page === page));
    const y = document.getElementById("year");
    if (y) y.textContent = new Date().getFullYear();
    const foot = document.querySelector(".site-footer");
    if (foot) foot.insertAdjacentHTML("afterbegin", `<div class="foot-token">Official token <b>$${QEY.symbol}</b> on ${QEY.networkName}
      <code title="${QEY.address}">${short(QEY.address)}</code><button class="btn tiny" type="button" data-copy-qey>Copy CA</button>
      <a href="${QEY.dexscreener}" target="_blank" rel="noopener">Chart ↗</a></div>`);
    const cta = document.querySelector(".header-cta");
    if (cta) cta.insertAdjacentHTML("afterbegin", `<a class="qey-chip" href="/#qey" title="Official token: $${QEY.symbol}">$${QEY.symbol}</a>`);
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-copy-qey]"); if (b) copy(b, QEY.address); });
  });
})();
