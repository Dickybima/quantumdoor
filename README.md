# Quantum Door

Dasbor kesiapan blockchain menghadapi komputer kuantum: kurva apa yang dipakai tiap chain untuk tanda tangan, public key mana yang sudah terekspos, dan sejauh mana tiap chain bermigrasi ke tanda tangan post-quantum.

## Halaman

- **Home** (`index.html`): penjelasan project, apa itu Q-Day, cara kerja skor, dan jaringan paling siap.
- **Chains** (`chains.html`): tabel kesiapan per chain dan grafik paparan BTC.
- **Scan** (`scan.html`):
  - **Token scan**: paste contract address (CA) token di Robinhood Chain, Elysium, Base, Solana, atau BSC. Hasilnya berisi data pasar, cek keamanan kontrak, dan paparan kuantum (apakah public key admin/owner sudah terlihat on-chain). Bisa dibagikan lewat tautan `scan.html?ca=<address>&network=<id>`.
  - **Network scan**: skor 0–100 dan grade untuk semua jaringan terdaftar.
  - Panduan koneksi MCP.

## API token scan

`GET /api/token?address=<CA>&network=<auto|robinhood|elysium|base|solana|bsc>`

| Jaringan | Pasar | Keamanan | On-chain |
|---|---|---|---|
| Robinhood Chain | DexScreener | GoPlus | RPC |
| Elysium | DexScreener | (GoPlus belum mendukung) | RPC |
| Base | DexScreener | GoPlus, Honeypot.is | RPC |
| BSC | DexScreener | GoPlus, Honeypot.is | RPC |
| Solana | DexScreener | GoPlus, RugCheck | RPC (mint/freeze authority) |

## MCP server

Endpoint `/api/mcp` (Vercel serverless function, Streamable HTTP) memakai data dan rumus skor yang sama dengan website. Tool yang tersedia: `scan_all_networks`, `get_network_score`, `list_networks`, `scan_token`, `get_btc_exposure`.

```bash
claude mcp add --transport http quantum-door https://quantumdoor.vercel.app/api/mcp
```

## Skor

Key exposure (30) + post-quantum stage (30) + usable today (25) + key rotation (15). Grade: Ready 80+, Preparing 50–79, Exposed 25–49, Vulnerable di bawah 25. Rumusnya ada di `js/score.js`.

## Fitur tabel Chains

- **Kartu paparan Bitcoin**: persentase suplai BTC yang public key-nya sudah terlihat, beserta rincian per jenis (reused address, P2PK, Taproot, lainnya).
- **Grafik historis** dengan crosshair dan tooltip saat di-hover. Datanya perkiraan.
- **Tabel per chain** dengan kolom Signs With, Key Exposure, Key Rotation, Post-Quantum Stage, Post-Quantum Scheme, dan Usable Today. Bisa dicari dan diurutkan.
- **Panel detail**: klik baris untuk melihat catatan lengkap.
- **Ekspor CSV** untuk tabel, rincian paparan, dan grafik.

## Menjalankan

Halaman-halamannya statis, tanpa build step:

```bash
python3 -m http.server 8080
```

Lalu buka http://localhost:8080. Endpoint `/api/mcp` dan `/api/token` hanya berjalan di Vercel (atau dengan `vercel dev`).

## Struktur

```
index.html            Home
chains.html           Tabel per chain + grafik BTC
scan.html             Scan semua jaringan + info MCP
api/mcp.js            MCP server (Vercel function)
api/token.js          API token scan (Vercel function)
lib/token-scan.js     Mesin token scan (dipakai API & MCP)
lib/networks.js       Daftar jaringan token scan (RPC, id GoPlus, dll.)
js/token-scan.js      Tampilan token scan
css/styles.css        Tampilan
js/score.js           Rumus skor (dipakai browser & MCP)
js/common.js          Helper bersama (logo, nav aktif)
js/home.js            Script Home
js/chains-page.js     Kartu, grafik, tabel, drawer, CSV
js/scan.js            Animasi scan, kartu skor, panel MCP
data/chains.js        Dataset per chain (edit di sini)
data/btc-exposure.js  Snapshot & riwayat paparan BTC
assets/logos/         Logo chain (<id>.png)
```

## Sumber data

- Baris Bitcoin, Ethereum, BSC, XRPL, Solana serta snapshot paparan BTC mengikuti halaman Quantum Readiness DefiLlama (Des 2026).
- Baris lain adalah penilaian Quantum Door sendiri.
- `historyApprox` di `data/btc-exposure.js` hanya perkiraan bentuk kurva. Ganti dengan hasil analisis UTXO sungguhan sebelum mengutip angkanya.

Untuk chain baru: tambahkan objek ke `data/chains.js`, taruh logonya di `assets/logos/<id>.png`, lalu tambahkan id-nya ke `LOGOS` di `js/common.js`.

> Bukan nasihat keuangan. Selalu cek sumber primer (BIP, EIP, roadmap resmi).
