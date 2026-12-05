# Size Chart Maker

Bikin size chart bergambar untuk **celana**, **baju**, dan **jaket**: isi ukuran,
sketsa flat lay langsung ikut berubah, lalu unduh PNG 1080 × 1350 px yang siap
dikirim ke pelanggan lewat WhatsApp.

Satu chart memuat satu set ukuran. Belum ada grading S/M/L/XL.

[Coba Size Chart Maker](https://reyno-size-chart.vercel.app/)

## Jalankan secara lokal

Gunakan Node.js 20.9 atau lebih baru.

```sh
npm ci
npm run dev
```

Buka [localhost:3000](http://localhost:3000). Pilih jenis pakaian, isi kolom ukuran, lalu klik **Unduh PNG**. Gunakan `npm run lint` untuk pemeriksaan kode dan `npm run build` untuk membuat build produksi.

## Struktur proyek

| Path | Isi |
| --- | --- |
| `data/garments.json` | Definisi tipe garment + field ukuran (satu-satunya sumber data) |
| `lib/geometry/shared.ts` | Konstanta layout kanvas, tipe `MeasureLine` & `Sketch`, helper |
| `lib/geometry/celana.ts` | Sketsa celana |
| `lib/geometry/atasan.ts` | Sketsa baju & jaket (satu fungsi, beda opsi) |
| `lib/geometry/index.ts` | `buildSketch(garmentId, measurements)` |
| `components/ChartCanvas.tsx` | Render SVG chart (judul, sketsa, garis ukur, footer) |
| `lib/exportPng.ts` | SVG → canvas → PNG → download |

## Aturan yang harus dijaga

**Fungsi geometry wajib pure.** Tanpa DOM, tanpa `window`, tanpa hooks. Sama
untuk `ChartCanvas`. Ini syarat supaya chart yang sama bisa dirender di server
saat integrasi bot WhatsApp.

**Isi SVG hanya atribut inline.** Tanpa class Tailwind dan tanpa CSS eksternal
di dalam `<svg>` chart — keduanya hilang saat SVG dirender ke canvas.

**Font sistem saja di dalam SVG.** Webfont tidak ikut terbawa ke PNG.

**Bentuk sketsa di-clamp, angka label tidak.** Rasio lebar/panjang dibatasi
supaya input ekstrem tetap tergambar sebagai pakaian, tapi teks label selalu
menampilkan angka asli yang diinput.

## Menambah jenis pakaian

1. Tambah entri di `data/garments.json` (`id`, `label`, `hint`, `example`, `fields`).
2. Tambah `id` baru ke union `GarmentId` di `lib/types.ts`.
3. Bikin fungsi sketsa di `lib/geometry/` yang mengembalikan `Sketch`.
4. Daftarkan di `BUILDERS` pada `lib/geometry/index.ts`.

UI tidak perlu disentuh — form dan tab dibangun dari JSON.

## Rencana integrasi WhatsApp

Belum dikerjakan. Jalur yang sudah disiapkan: tambah route handler
`app/api/chart/route.ts` yang menerima `{ garment, measurements }`, panggil
`buildSketch`, render `ChartCanvas` dengan `renderToStaticMarkup`, lalu ubah
SVG ke PNG di server (misalnya `@resvg/resvg-js`). Bot WA/n8n cukup POST ke
endpoint itu. Key di `MeasureField.key` sengaja pakai snake_case Indonesia
(`lebar_pinggang`, `panjang_depan`) supaya gampang dipetakan dari teks chat.

## Tampilan

![Tampilan Size Chart Maker 1](screenshots/tampilan-1.webp)

## Lisensi

Kode sumber proyek ini memakai [lisensi MIT](LICENSE). Aset bawaan kerangka Next.js mengikuti ketentuan asalnya.
