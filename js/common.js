// Shared browser helpers for every Quantum Door page.
(function () {
  "use strict";
  const LOGOS = new Set(["bitcoin", "ethereum", "solana", "algorand", "qrl", "starknet", "cardano", "sui", "aptos", "near", "polkadot", "cosmos", "xrpl", "bnb", "tron", "avalanche", "hedera", "litecoin", "dogecoin", "monero", "zcash"]);
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const hue = (str) => [...str].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 0);
  const initials = (c) => `<span class="avatar" style="background:hsl(${hue(c.id)} 55% 40%)">${esc(c.ticker.slice(0, 3))}</span>`;
  const avatar = (c) => LOGOS.has(c.id)
    ? `<img class="avatar" src="assets/logos/${c.id}.png" alt="" loading="lazy" onerror="this.outerHTML=this.dataset.fallback" data-fallback="${esc(initials(c))}">`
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
