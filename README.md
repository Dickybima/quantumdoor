# Quantum Door

Dasbor kesiapan blockchain menghadapi komputer kuantum: kurva apa yang dipakai tiap chain untuk tanda tangan, public key mana yang sudah terekspos, dan sejauh mana tiap chain bermigrasi ke tanda tangan post-quantum.

## Fitur

- **Kartu paparan Bitcoin**: persentase suplai BTC yang public key-nya sudah terlihat, beserta rincian per jenis (reused address, P2PK, Taproot, lainnya).
- **Grafik historis** dengan crosshair dan tooltip saat di-hover. Datanya perkiraan.
- **Tabel per chain** dengan kolom Signs With, Key Exposure, Key Rotation, Post-Quantum Stage, Post-Quantum Scheme, dan Usable Today. Bisa dicari dan diurutkan.
- **Panel detail**: klik baris untuk melihat catatan lengkap.
- **Ekspor CSV** untuk tabel, rincian paparan, dan grafik.

## Menjalankan

Situs ini statis, tanpa build step:

```bash
python3 -m http.server 8080
```

Lalu buka http://localhost:8080.

## Struktur

```
index.html            Halaman utama
css/styles.css        Tampilan
js/app.js             Kartu, grafik, tabel, drawer, CSV
data/chains.js        Dataset per chain (edit di sini)
data/btc-exposure.js  Snapshot & riwayat paparan BTC
assets/logos/         Logo chain (<id>.png)
```

## Sumber data

- Baris Bitcoin, Ethereum, BSC, XRPL, Solana serta snapshot paparan BTC mengikuti halaman Quantum Readiness DefiLlama (Des 2026).
- Baris lain adalah penilaian Quantum Door sendiri.
- `historyApprox` di `data/btc-exposure.js` hanya perkiraan bentuk kurva. Ganti dengan hasil analisis UTXO sungguhan sebelum mengutip angkanya.

Untuk chain baru: tambahkan objek ke `data/chains.js`, taruh logonya di `assets/logos/<id>.png`, lalu tambahkan id-nya ke `LOGOS` di `js/app.js`.

> Bukan nasihat keuangan. Selalu cek sumber primer (BIP, EIP, roadmap resmi).
