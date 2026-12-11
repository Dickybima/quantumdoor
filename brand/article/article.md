# What happens to your crypto on Q-Day?

[Cover: 00-cover.png]

One day, a large enough quantum computer will be able to break the cryptography that protects almost every crypto wallet in use today. Researchers call that moment **Q-Day**.

Nobody knows the exact year. But the money that is at risk is already on-chain, and blockchains take years to change their signature schemes. So the useful question isn't *when*. It's *who is ready, and who is exposed?*

That is what we built **Qeyhole** to answer.

## How a quantum computer steals a wallet

[Image: 01-how-the-attack-works.png]

Your wallet is protected by a private key. From it you get a public key, and from that an address.

- When you **send** a transaction, your wallet signs it, and the signature reveals your **public key**.
- That public key stays on the blockchain forever.
- Classical computers can't turn a public key back into a private key. A quantum computer running **Shor's algorithm** can. It breaks the elliptic-curve schemes most chains use: ECDSA on secp256k1 (Bitcoin, Ethereum, BSC, Base) and Ed25519 (Solana and others).
- With the private key, an attacker can sign as you and move your funds.

The key point: **the danger starts the moment your public key is visible**, not the moment you lose your seed phrase.

## 34% of bitcoin is already exposed

[Image: 02-bitcoin-exposure.png]

About **34% of all bitcoin** (around $322B) sits at addresses whose public key is already on-chain:

- **Reused addresses (24.6%):** the address has spent before, so its key is in an old transaction.
- **P2PK (8.4%):** early outputs, including many coins mined in 2009–2010, that put the public key directly in the output.
- **Taproot (0.9%):** P2TR outputs commit to a tweaked public key directly.
- **Other (<0.1%):** bare multisig and other script types.

On Q-Day, these coins don't need any mistake from their owners to be taken. They are simply reachable.

## 25 chains, ranked

[Image: 03-readiness-scoreboard.png]

Qeyhole tracks 25 networks and gives each one a **quantum readiness score from 0 to 100**. The picture today:

- **Ready (2):** QRL and Abelian were designed post-quantum from day one.
- **Preparing (2):** XRPL and Algorand have real post-quantum work underway.
- **Exposed (6):** Ethereum, Bitcoin, BSC, Aptos, Solana and Tron have proposals or research, but nothing users can rely on yet.
- **Vulnerable (15):** most other chains, including Base, Robinhood Chain and Elysium, have no concrete migration path yet.

The average score is **29/100**.

## How the score works

[Image: 05-how-we-score.png]

Each chain is scored on four things:

1. **Key exposure (30 pts):** is the public key hidden until the first spend, or visible from the start?
2. **Post-quantum stage (30 pts):** none → research → proposal → testnet → mainnet.
3. **Usable today (25 pts):** can a normal user actually hold funds under a post-quantum scheme right now?
4. **Key rotation (15 pts):** can you switch to a new key without moving your funds?

Every input is shown on the site, so you can check, and challenge, each number.

## Scan any token

[Image: 04-token-scan.png]

Paste a contract address on **Base, Solana, BSC, Robinhood Chain or Elysium**, and Qeyhole shows:

- **Market data:** price, market cap, liquidity, volume and holders.
- **Contract risks:** honeypot, buy/sell tax, mint, proxy, blacklist, and mint/freeze authority on Solana.
- **Quantum exposure:** the network's readiness score, and whether the token's **admin key is already on-chain**.

Example: the owner wallet of USDT on BSC has sent 2,196 transactions. Its public key is public, so on Q-Day a quantum attacker could take admin control of the contract.

## Built for AI agents

[Image: 06-mcp.png]

Qeyhole ships an **MCP server**, so you can plug it into Claude or any MCP client and just ask: *"Is this token quantum-safe?"*

```
claude mcp add --transport http qeyhole https://www.qeyhole.xyz/api/mcp
```

## What you can do today

- **Don't reuse addresses.** A fresh address keeps your public key hidden until you spend.
- **Move coins out of old P2PK and reused addresses.**
- **Check what you hold.** Scan your chains and tokens on Qeyhole.
- **Follow your chain's post-quantum roadmap**, and push for one if it doesn't exist.

Q-Day hasn't arrived. The door is still open, for now.

👉 **qeyhole.xyz**

*Not financial advice. Scores are an editorial assessment based on public roadmaps and may change.*
