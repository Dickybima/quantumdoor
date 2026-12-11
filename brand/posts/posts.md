# Qeyhole: 10 posts for X

Each post goes with the image of the same number.

## 1 · 01-public-key.png
Everyone guards their seed phrase.

But on Q-Day, the weak point isn't your seed. It's your public key.

Every time you send a transaction, it goes on-chain. A big enough quantum computer can turn it back into your private key.

## 2 · 02-harvest-now.png
"Quantum is 10+ years away, why care now?"

Because the attack doesn't start on Q-Day.

Every public key ever published is already archived on-chain, forever. Harvest now, crack later.

Your exposure is being recorded today.

## 3 · 03-btc-34.png
34% of all bitcoin already has its public key on-chain.

That's ~$323B that wouldn't need a hack, a phishing link or a leaked seed on Q-Day.

Just a quantum computer and time.

Check the rest at qeyhole.xyz

## 4 · 04-p2pk.png
The oldest bitcoin is the most exposed.

Early P2PK outputs (2009–2010 era) put the full public key right in the output. No hash, no hiding.

8.4% of all BTC, ~$80B, sits there today. Many of those coins will never move again.

## 5 · 05-address-reuse.png
Easiest quantum defense you can do today: stop reusing addresses.

Fresh address → only a hash is public.
Reused address → your public key is already out.

24.6% of all BTC sits in reused addresses. Don't be part of that number.

## 6 · 06-only-2-ready.png
We scored 25 blockchains on quantum readiness.

Ready: 2
Preparing: 2
Exposed: 6
Vulnerable: 15

Average score: 29/100.

Most of crypto has no working post-quantum path yet. Where does your chain rank? qeyhole.xyz/chains

## 7 · 07-btc-vs-eth.png
Bitcoin vs Ethereum, quantum readiness:

BTC 40/100: hashed addresses help, BIP-360/361 are drafts.
ETH 43/100: further along on PQ accounts (devnets), but every signed tx exposes the key.

Neither can rotate keys without moving funds.

Close race. Both still "Exposed".

## 8 · 08-admin-key.png
Nobody checks this when they ape a token:

Is the admin key already exposed?

USDT on BSC: the owner wallet has sent 2,196 transactions, so its public key is on-chain. Mint, pause, blacklist: on Q-Day, whoever cracks that key controls them.

Scan any CA: qeyhole.xyz/scan

## 9 · 09-pq-signature-sizes.png
Why can't chains just "switch to post-quantum"?

Size.

Ed25519 signature: 64 bytes
ML-DSA-44: 2,420 bytes
SLH-DSA-128s: 7,856 bytes

That's 38–120x bigger. More block space, higher fees, new wallets. Migration takes years, so it has to start now.

## 10 · 10-ask-your-agent.png
You can now ask your AI agent if a token is quantum-safe.

Qeyhole ships an MCP server: chain scores, BTC exposure and token scans on Base, Solana, BSC, Robinhood Chain & Elysium.

claude mcp add --transport http qeyhole https://www.qeyhole.xyz/api/mcp
