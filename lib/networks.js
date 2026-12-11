// Networks supported by the token scanner.
"use strict";
module.exports = {
  robinhood: { id: "robinhood", name: "Robinhood Chain", kind: "evm", chainId: 4663, dexscreener: "robinhood", goplus: "4663", honeypot: null,
    rpc: ["https://rpc.mainnet.chain.robinhood.com"], explorer: null },
  elysium: { id: "elysium", name: "Elysium", kind: "evm", chainId: 99901, dexscreener: "elysium", goplus: null, honeypot: null,
    rpc: ["https://rpc.elysium.kinetiq.xyz"], explorer: null },
  base: { id: "base", name: "Base", kind: "evm", chainId: 8453, dexscreener: "base", goplus: "8453", honeypot: 8453,
    rpc: ["https://mainnet.base.org", "https://base-rpc.publicnode.com"], explorer: "https://basescan.org/token/" },
  bsc: { id: "bsc", dataId: "bnb", name: "BSC", kind: "evm", chainId: 56, dexscreener: "bsc", goplus: "56", honeypot: 56,
    rpc: ["https://bsc-dataseed.bnbchain.org", "https://bsc-rpc.publicnode.com"], explorer: "https://bscscan.com/token/" },
  solana: { id: "solana", name: "Solana", kind: "solana", dexscreener: "solana", goplus: "solana",
    rpc: ["https://api.mainnet-beta.solana.com", "https://solana-rpc.publicnode.com"], explorer: "https://solscan.io/token/" },
};
