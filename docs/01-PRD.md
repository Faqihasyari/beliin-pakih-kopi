# 01 — Product Requirements Document (PRD)

## Beliin Pakih Kopi — Web3 Tip Jar & Guestbook

| Atribut | Nilai |
|---|---|
| Nama Aplikasi | Beliin Pakih Kopi |
| Jenis Produk | dApp satu halaman (single-page) — Tip Jar + On-Chain Guestbook |
| Jaringan | Ethereum Sepolia Testnet (Chain ID: `11155111`) |
| Mata Uang | ETH Sepolia (testnet, tanpa nilai uang asli) |
| Bahasa UI & Dokumentasi | Bahasa Indonesia (istilah teknis Web3/Solidity tetap dalam bahasa Inggris) |
| Tipe Proyek | Proyek portofolio pemula Web3 |
| Konsumen Dokumen | AI Coding Agent (Antigravity) dan developer manusia |

---

## 1. Tujuan Produk

Membangun dApp tip jar sekaligus buku tamu on-chain bernama **Beliin Pakih Kopi** di jaringan Sepolia Testnet. Pengunjung dapat mengirim tip dalam ETH Sepolia beserta nama dan pesan dukungan. Seluruh data tersimpan permanen di smart contract dan dapat dibaca siapa pun tanpa server pihak ketiga.

Proyek ini bertujuan mendemonstrasikan fundamental integrasi smart contract di frontend:

1. **Connect Wallet** (RainbowKit).
2. **Read Contract** (`getMemos`, `owner`, saldo contract).
3. **Write Contract** (`beliKopi`, `tarikSaldo`).
4. **Penanganan status transaksi** (idle, menunggu wallet, pending, sukses, gagal).

---

## 2. Target Pengguna

| Peran | Deskripsi | Kebutuhan Utama |
|---|---|---|
| **Pengunjung / Pendukung** | Siapa pun yang membuka halaman, dengan atau tanpa wallet terhubung | Membaca buku tamu tanpa connect wallet; mengirim tip + pesan dengan mudah |
| **Pemilik Contract (Pakih)** | Alamat wallet yang men-deploy contract (`owner`) | Memantau saldo terkumpul; menarik seluruh dana ke wallet pribadi |

---

## 3. Fitur Utama (MVP)

### F1 — Header Aplikasi
- Judul **"Beliin Pakih Kopi"** dan deskripsi singkat: "Traktir Pakih secangkir kopi dan tinggalkan pesan abadi di blockchain Sepolia ☕".
- Tombol **Connect Wallet** (RainbowKit `ConnectButton`).

### F2 — Kartu Form Pengiriman Tip
- Input **Nama Pengirim**.
- Input **Pesan Dukungan**.
- Tombol **pilihan cepat (Quick-Select)**:
  - 1 Kopi = `0.001 ETH`
  - 3 Kopi = `0.003 ETH`
  - 5 Kopi = `0.005 ETH`
- Input **nominal custom ETH** (bebas).
- Tombol kirim **"Kirim Kopi"**.

### F3 — Panel Khusus Pemilik (Owner Withdraw Box)
- Hanya dirender jika `address === ownerAddress` (perbandingan case-insensitive).
- Menampilkan total saldo ETH di dalam smart contract.
- Tombol **"Tarik Saldo (Withdraw)"**.

### F4 — Daftar Buku Tamu On-Chain (Guestbook Feed)
- Menampilkan seluruh pesan dukungan, **terbaru di urutan paling atas (newest first)**.
- Setiap entri berisi: nama pengirim, alamat wallet yang dipersingkat (`0x1234...5678`), nominal ETH, waktu pengiriman, dan isi pesan.
- Dapat dibaca tanpa connect wallet.

---

## 4. Kriteria Penerimaan (Acceptance Criteria)

### AC-F1 Header
- [ ] Judul "Beliin Pakih Kopi" dan deskripsi tampil di bagian atas halaman.
- [ ] Tombol Connect Wallet tampil dan berfungsi melalui RainbowKit.

### AC-F2 Form Tip
- [ ] Tiga tombol pilihan cepat (`0.001`, `0.003`, `0.005` ETH) tampil dan mengisi nominal saat diklik; tombol terpilih tampil dengan status aktif.
- [ ] Mengetik nominal custom membatalkan pilihan cepat, dan sebaliknya.
- [ ] Tombol kirim **dinonaktifkan** jika nama kosong, pesan kosong, atau nominal `<= 0`/tidak valid.
- [ ] Jika wallet belum terhubung, teks tombol berubah menjadi **"Hubungkan Wallet Terlebih Dahulu"** dan tombol nonaktif.
- [ ] Jika jaringan bukan Sepolia, form terkunci dan muncul tombol **"Ganti ke Sepolia"**.
- [ ] Saat menunggu konfirmasi wallet, tombol menampilkan "Menunggu konfirmasi wallet...".
- [ ] Setelah hash transaksi diterima, tombol menampilkan "Menunggu konfirmasi jaringan (Pending)...".
- [ ] Transaksi sukses → toast sukses muncul, form direset, saldo contract bertambah, dan pesan baru langsung tampil di daftar buku tamu tanpa reload.
- [ ] Transaksi ditolak user → pesan "Transaksi dibatalkan oleh pengguna" tampil tanpa merusak UI.
- [ ] Saldo ETH Sepolia tidak cukup → peringatan jelas bahwa saldo tidak cukup untuk tip + gas fee.

### AC-F3 Panel Owner
- [ ] Panel **tidak ada di DOM** untuk pengunjung biasa atau wallet yang tidak terhubung.
- [ ] Panel muncul saat wallet terhubung sama dengan `owner` contract.
- [ ] Saldo contract tampil dalam ETH dan ter-update otomatis setelah ada tip masuk atau withdraw.
- [ ] Tombol Withdraw nonaktif jika saldo contract `0`.
- [ ] Setelah withdraw sukses, saldo contract tampil `0 ETH`, dan toast sukses muncul.

### AC-F4 Guestbook
- [ ] Daftar tampil tanpa connect wallet.
- [ ] Urutan newest first.
- [ ] Alamat dipersingkat dengan format `0x1234...5678`.
- [ ] Nominal tampil dalam ETH (hasil `formatEther`) dan waktu dalam format lokal Indonesia.
- [ ] Ada state loading ("Memuat buku tamu...") dan state kosong ("Belum ada pesan. Jadilah yang pertama!").
- [ ] Ada state error dengan tombol "Coba Lagi" jika pembacaan contract gagal.

### AC-Umum
- [ ] Seluruh teks UI berbahasa Indonesia.
- [ ] Tampilan responsif (mobile-first).
- [ ] Tidak ada database terpusat; seluruh data berasal dari smart contract.
- [ ] Nama fungsi, event, dan tipe data di frontend identik dengan `03-CONTRACT-SPEC.md`.

---

## 5. Non-Goals (Batasan Ruang Lingkup)

- ❌ Tidak menggunakan database terpusat (PostgreSQL, Firebase, Supabase, dsb.).
- ❌ Tidak mendukung Mainnet maupun jaringan/multi-chain lain selain **Sepolia**.
- ❌ Tidak ada autentikasi email/password; identitas hanya berupa alamat wallet.
- ❌ Tidak ada fitur edit/hapus pesan (data on-chain bersifat permanen).
- ❌ Tidak ada `transferOwnership`, proxy/upgradeable contract, atau multi-owner.
- ❌ Tidak ada backend/API server, indexer (The Graph), maupun pagination on-chain pada MVP.
- ❌ Tidak ada dukungan token ERC-20; hanya ETH native.
- ❌ Tidak ada audit keamanan formal (proyek edukasi/portofolio).

---

## 6. Keputusan Teknis Ringkas

| Aspek | Keputusan |
|---|---|
| Smart Contract | Solidity `^0.8.20`, file `BeliinPakihKopi.sol`, deploy manual via Remix IDE |
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS |
| Web3 Library | Wagmi v2, Viem, RainbowKit, TanStack React Query |
| Notifikasi | `react-hot-toast` (tambahan di luar daftar blueprint) |
| Helper | `src/lib/utils.ts` (tambahan di luar struktur blueprint) |
| RPC | Alchemy Sepolia (`NEXT_PUBLIC_SEPOLIA_RPC_URL`) |
| WalletConnect | Reown/WalletConnect Cloud (`NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`) |
| Alur Deploy | Contract di-deploy di Remix → salin Contract Address & ABI ke `src/constants/contract.ts` dan `.env.local` |

---

## 7. Risiko & Catatan

| Risiko | Mitigasi |
|---|---|
| Pesan on-chain bersifat permanen dan publik | Tampilkan catatan di form: "Pesanmu akan tersimpan permanen di blockchain." |
| `getMemos()` mengembalikan seluruh array (ukuran respons membesar seiring waktu) | Dapat diterima untuk MVP testnet; pagination dicatat sebagai pengembangan lanjutan |
| Konten pesan tidak dimoderasi | Frontend merender sebagai teks biasa (React meng-escape otomatis); tidak ada `dangerouslySetInnerHTML` |
| Alamat contract salah/belum diisi | Frontend menampilkan pesan konfigurasi jika `NEXT_PUBLIC_CONTRACT_ADDRESS` kosong |
| String sangat panjang menaikkan gas fee | Frontend membatasi nama maksimal 50 karakter dan pesan maksimal 280 karakter |

---

## 8. Urutan Pengerjaan yang Disarankan

1. Tulis dan deploy smart contract di Remix IDE (`03-CONTRACT-SPEC.md`).
2. Inisialisasi proyek Next.js dan pasang dependensi (`04-FRONTEND-TECH.md`, bagian 1).
3. Isi `.env.local` dan `src/constants/contract.ts` dengan Contract Address dan ABI hasil deploy.
4. Bangun `Web3Providers`, `layout.tsx`, dan `Header`.
5. Bangun `GuestbookList` (read-only) untuk memverifikasi koneksi ke contract.
6. Bangun `TipForm` (write `beliKopi`).
7. Bangun `OwnerPanel` (write `tarikSaldo`).
8. Uji seluruh edge case pada `02-USER-FLOW.md`.
