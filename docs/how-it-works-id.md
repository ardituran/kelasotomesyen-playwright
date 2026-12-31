# Cara kerja repo ini (bahasa Indonesia casual)

Repo ini isinya test otomasi E2E buat situs latihan `test.kelasotomesyen.com`. Alatnya Playwright + TypeScript. Ada 57 test yang jalan di browser Chromium.

Kalau mau versi lengkap dalam bahasa Inggris, buka [how-it-works.md](how-it-works.md).

## Pasang di laptop (10 menit)

Syaratnya:

- Node.js versi 22 LTS atau lebih baru. Cek pakai `node -v`.
- npm, sudah ikut Node. Cek pakai `npm -v`.
- Git. Cek pakai `git --version`.

Langkahnya:

```bash
git clone https://github.com/ardituran/kelasotomesyen-playwright.git
cd kelasotomesyen-playwright
npm ci
npx playwright install chromium
cp .env.example .env
```

Isi dua baris di `.env` pakai akun latihan kamu sendiri:

```
KLS_OTOMES_EMAIL=email-kamu@example.com
KLS_OTOMES_PASSWORD=password-kamu
```

Lalu jalankan:

```bash
npm run test:smoke   # 6 test terpendek, cocok buat cek pertama
npm test             # semua 57 test, sekitar 10 menit kalau satu worker
```

Cara tahu berhasil: muncul `57 passed`, folder `playwright-report/` berisi laporan, dan tidak ada produk sisa di situs. Jangan pernah commit `.env` atau `playwright/.auth/user.json`, dua file itu isinya kredensial.

## Yang diuji

- **API**: login, buat, baca, ubah, hapus produk, dan pesan error 400, 401, 404.
- **UI**: login, register, CRUD produk, datepicker custom, validasi, search, filter, pagination, badge stok, download APK, foto profil, halaman API docs, tampilan mobile, aksesibilitas, dan snapshot visual.
- **BDD**: 5 skenario Gherkin di folder `features/` yang pakai page object yang sama.
- **Auth setup**: login sekali di `tests/auth.setup.ts`, lalu session disimpan untuk semua test UI.

## Alur satu kali run

1. Project `setup` jalan lebih dulu. Dia login lewat halaman login, lalu simpan cookie dan `localStorage` ke `playwright/.auth/user.json`.
2. Test UI dan BDD memakai session itu. Jadi tidak perlu login 40 kali.
3. Setiap test dapat data sendiri. Fixture `runTag` bikin awalan unik, contoh `AUTO-m4x9-ab12`. Semua produk yang dibuat test diawali awalan itu.
4. Setelah test selesai, fixture `productsApi` menghapus semua produk berawalan `runTag` itu. Ini tetap jalan walau test-nya gagal.
5. Playwright bikin laporan HTML di `playwright-report/`. Screenshot dan video cuma disimpan untuk test yang gagal.

## Folder penting

- `src/pages/`: page object. Satu file untuk satu halaman atau komponen.
- `src/api/`: client API, termasuk retry otomatis waktu situs jawab `429`.
- `src/data/`: daftar kategori, pembuat payload, dan helper tanggal Jakarta.
- `tests/fixtures.ts`: `runTag`, `productsApi` dengan pembersihan data, dan `seedProduct`.
- `tests/api/` dan `tests/ui/`: semua spec.
- `features/` dan `tests/bdd/steps/`: lapisan BDD.
- `docs/`: semua dokumentasi, termasuk file ini.

## Waktu test merah

- **`429 Batas latihan tercapai`**: situsnya dibatasi permintaannya per menit. Tunggu satu menit, pakai `WORKERS=1`, jalankan lagi.
- **Elemen tidak ketemu**: situsnya berubah. Buka halamannya, cek `data-testid`, lalu perbarui page object.
- **Snapshot visual beda**: cek gambar bedanya. Kalau perubahannya memang disengaja, jalankan `npx playwright test tests/ui/visual.spec.ts --update-snapshots`.
- **Rule aksesibilitas baru muncul**: tambahkan ke daftar `KNOWN` di `tests/ui/accessibility.spec.ts` hanya setelah ada orang yang memeriksa.

## Batas dan catatan jujur

- Tidak ada load testing. Situs ini dipakai bersama dan dibatasi rate limit.
- Test register tidak membuat akun sungguhan, karena akun tidak bisa dihapus.
- Foto profil cuma tampil di browser, tidak dikirim ke server.
- Aksesibilitas hanya memeriksa temuan level serious dan critical.
- Situsnya milik orang lain. Data test selalu dibersihkan, dan tidak ada kode yang mengubah konfigurasi situs.

Kalau mau mulai menambah test, baca [maintain-with-ai.md](maintain-with-ai.md) atau pilih batas yang belum diuji, misalnya ukuran foto 1 MB.
