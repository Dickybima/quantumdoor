# Quantum Door

Dasbor yang memeringkat kesiapan blockchain menghadapi **Q-Day**, yaitu saat komputer kuantum mampu memecahkan kriptografi kurva eliptik (ECDSA, Ed25519) dengan algoritma Shor.

## Fitur

- **Leaderboard kesiapan**: skor 0–100, grade, skema tanda tangan, tahap roadmap post-quantum (PQ), paparan public key, dan crypto agility. Tabel bisa diurutkan, dicari, dan difilter.
- **Panel detail**: klik sebuah chain untuk melihat rincian skor, catatan, dan sumber.
- **Q-Day simulator**: geser tahun Q-Day untuk melihat chain mana yang sudah bermigrasi tepat waktu dan mana yang berisiko.
- **Metodologi** yang transparan; skor dihitung langsung dari data.

## Menjalankan

Situs ini statis, tanpa build step:

```bash
python3 -m http.server 8080
```

Lalu buka http://localhost:8080. Bisa juga di-deploy apa adanya ke GitHub Pages, Vercel, atau Netlify.

## Struktur

```
index.html      Halaman utama
css/styles.css  Tampilan
js/app.js       Skoring, tabel, drawer, simulator
data/chains.js  Dataset chain (edit di sini)
assets/logos/   Logo chain (<id>.png)
```

## Menambah atau memperbaiki data

Tambahkan objek baru ke `data/chains.js`. Arti setiap field dijelaskan di bagian atas file tersebut. Skor dan grade dihitung otomatis.

> Data berupa penilaian editorial, bukan nasihat keuangan. Selalu cek sumber primer (BIP, EIP, roadmap resmi).
