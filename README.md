# Qeyhole

Live: https://www.qeyhole.xyz (`qeyhole.xyz` dan `quantumdoor.vercel.app` dialihkan ke sini).

Dasbor kesiapan blockchain menghadapi komputer kuantum: kurva apa yang dipakai tiap chain untuk tanda tangan, public key mana yang sudah terekspos, dan sejauh mana tiap chain bermigrasi ke tanda tangan post-quantum.

## Token resmi: $QEYH0LE

- Jaringan: Robinhood Chain
- Contract address: `0xd2118256ce7b52da62558010240c21f1406dc2bf`
- Chart: https://dexscreener.com/robinhood/0x3b98d2dc316f0e490e20ba7e4ac669f0508614e2c772d923011c6656922b74d7
- Konfigurasi di `js/common.js` (`QD.QEY`): dipakai untuk chip `$QEYH0LE` di header, kartu token di Home (`#qey`), footer, dan badge "Official Qeyhole token" di hasil scan.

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
claude mcp add --transport http qeyhole https://www.qeyhole.xyz/api/mcp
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

Lalu buka http://localhost:8080. Server ini hanya menyajikan halaman; scan token dan MCP butuh server di bawah.

Untuk menjalankan semuanya di lokal, termasuk `/api/token` dan `/api/mcp` (Node 18+):

```bash
node scripts/dev.js
```

Lalu buka http://localhost:3000.

## Tes

Uji semua halaman, tombol, filter, unduhan CSV, scan token di kelima jaringan, dan MCP (butuh Playwright + Chromium):

```bash
BASE=https://www.qeyhole.xyz node tests/e2e.js
```

Tanpa `BASE`, tes berjalan ke `http://localhost:3000`.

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
scripts/dev.js        Server lokal (halaman + API)
tests/e2e.js          Tes end-to-end seluruh fitur
data/chains.js        Dataset per chain (edit di sini)
data/btc-exposure.js  Snapshot & riwayat paparan BTC
assets/logos/         Logo chain (<id>.png)
```

## Sumber data

- Baris Bitcoin, Ethereum, BSC, XRPL, Solana serta snapshot paparan BTC mengikuti halaman Quantum Readiness DefiLlama (Des 2026).
- Baris lain adalah penilaian Qeyhole sendiri.
- `historyApprox` di `data/btc-exposure.js` hanya perkiraan bentuk kurva. Ganti dengan hasil analisis UTXO sungguhan sebelum mengutip angkanya.

Untuk chain baru: tambahkan objek ke `data/chains.js`, taruh logonya di `assets/logos/<id>.png`, lalu tambahkan id-nya ke `LOGOS` di `js/common.js`.

> Bukan nasihat keuangan. Selalu cek sumber primer (BIP, EIP, roadmap resmi).
