// Shared browser helpers for every Quantum Door page.
(function () {
  "use strict";
  const LOGOS = new Set(["bitcoin", "ethereum", "solana", "algorand", "qrl", "starknet", "cardano", "sui", "aptos", "near", "polkadot", "cosmos", "xrpl", "bnb", "tron", "avalanche", "hedera", "litecoin", "dogecoin", "monero", "zcash", "base", "robinhood", "elysium"]);
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const initials = (c) => `<span class="avatar" style="background:#3f3f46">${esc((c.ticker || c.name).slice(0, 3).toUpperCase())}</span>`;
  const avatar = (c) => (c.logo || LOGOS.has(c.id))
    ? `<img class="avatar" src="${esc(c.logo || `assets/logos/${c.id}.png`)}" alt="" loading="lazy" onerror="this.outerHTML=this.dataset.fallback" data-fallback="${esc(initials(c))}">`
    : initials(c);
  const GRADE_COLOR = { Ready: "var(--green)", Preparing: "var(--amber)", Exposed: "var(--orange)", Vulnerable: "var(--red)" };

  window.QD = { esc, avatar, GRADE_COLOR };

  // Highlight the current page in the nav and fill the footer year.
  document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.dataset.page;
    document.querySelectorAll("nav a[data-page]").forEach((a) => a.classList.toggle("active", a.dataset.page === page));
    const y = document.getElementById("year");
    if (y) y.textContent = new Date().getFullYear();
  });
})();
