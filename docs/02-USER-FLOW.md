# 02 — User Flow & Edge Cases

## Beliin Pakih Kopi — Web3 Tip Jar & Guestbook

Dokumen ini menjelaskan alur interaksi pengguna dan penanganan kondisi tak terduga (edge cases). Seluruh nama fungsi mengacu pada `03-CONTRACT-SPEC.md` dan seluruh nama hook mengacu pada `04-FRONTEND-TECH.md`.

---

## 1. Alur Pengunjung Mengirim Kopi

### 1.1 Diagram Alur

```
[Buka Halaman]
      │
      ▼
[Daftar Buku Tamu tampil — dibaca via getMemos() tanpa connect wallet]
      │
      ▼
[Klik "Connect Wallet" (RainbowKit)]
      │
      ▼
[Wallet terhubung di Sepolia?] ── Tidak ──► [Form terkunci + tombol "Ganti ke Sepolia"] ──► (ganti jaringan) ─┐
      │ Ya                                                                                                    │
      ◄───────────────────────────────────────────────────────────────────────────────────────────────────────┘
      ▼
[Pilih nominal: Quick-Select (1/3/5 Kopi) ATAU isi nominal custom ETH]
      │
      ▼
[Isi Nama & Pesan]
      │
      ▼
[Validasi frontend lolos?] ── Tidak ──► [Tombol nonaktif + pesan validasi inline]
      │ Ya
      ▼
[Klik "Kirim Kopi" → writeContract(beliKopi, value: parseEther(amount))]
      │
      ▼
[Popup MetaMask: konfirmasi transaksi]
      │
      ├── Ditolak ──► [Pesan: "Transaksi dibatalkan oleh pengguna"]
      │
      ▼ Dikonfirmasi
[UI: "Menunggu konfirmasi jaringan (Pending)..." — useWaitForTransactionReceipt]
      │
      ├── Revert/gagal ──► [Toast error + pesan gagal]
      │
      ▼ isSuccess = true
[Toast sukses → form direset → refetch getMemos & saldo contract]
      │
      ▼
[Pesan baru tampil di paling atas Guestbook; saldo contract bertambah]
```

### 1.2 Langkah Detail

| # | Langkah Pengguna | Respons Sistem |
|---|---|---|
| 1 | Membuka halaman | Header tampil; Guestbook memuat data lewat `useReadContract` → `getMemos` (tanpa wallet). Panel Owner tidak dirender. |
| 2 | Melihat daftar buku tamu | Menampilkan state loading → daftar (newest first) atau state kosong. |
| 3 | Klik **Connect Wallet** | Modal RainbowKit terbuka; pengguna memilih wallet (MetaMask, dll.). |
| 4 | Wallet terhubung | Tombol berubah menampilkan alamat/saldo. Jika bukan Sepolia, form terkunci dan muncul tombol "Ganti ke Sepolia". |
| 5 | Memilih nominal | Klik Quick-Select mengisi nominal otomatis (tombol aktif tersorot); atau mengetik nominal custom (pilihan cepat tidak lagi aktif). |
| 6 | Mengisi **Nama** dan **Pesan** | Validasi inline berjalan; tombol "Kirim Kopi" aktif jika semua valid. |
| 7 | Klik **Kirim Kopi** | `writeContract` dipanggil; tombol menampilkan "Menunggu konfirmasi wallet..." (`isPending`). |
| 8 | Konfirmasi di MetaMask | Hash transaksi diterima; tombol menampilkan "Menunggu konfirmasi jaringan (Pending)..." (`isConfirming`). Tautan ke Sepolia Etherscan ditampilkan. |
| 9 | Transaksi masuk blok | `isSuccess = true` → toast "Kopi berhasil dikirim! Terima kasih ☕"; form direset; `getMemos` dan saldo contract di-refetch otomatis. |
| 10 | Melihat hasil | Pesan baru tampil di urutan paling atas daftar buku tamu tanpa reload halaman. |

---

## 2. Alur Pemilik Menarik Dana (Withdraw)

### 2.1 Diagram Alur

```
[Pemilik membuka halaman & Connect Wallet (wallet deployer)]
      │
      ▼
[Sistem membaca owner() via useReadContract]
      │
      ▼
[connectedAddress == owner ? (perbandingan lowercase)]
      │ Tidak ──► [Panel Owner TIDAK dirender]
      │ Ya
      ▼
[Panel Owner muncul: menampilkan saldo contract (useBalance)]
      │
      ▼
[Klik "Tarik Saldo (Withdraw)" → writeContract(tarikSaldo)]
      │
      ▼
[Konfirmasi di wallet] ── Ditolak ──► [Pesan: "Transaksi dibatalkan oleh pengguna"]
      │
      ▼
[UI: "Menunggu konfirmasi jaringan (Pending)..."]
      │
      ▼ isSuccess = true
[Toast sukses → refetch saldo → tampil "0 ETH"; saldo berpindah ke wallet pemilik]
```

### 2.2 Langkah Detail

| # | Langkah | Respons Sistem |
|---|---|---|
| 1 | Pemilik connect wallet deployer di Sepolia | `useAccount` menyediakan `address`. |
| 2 | Sistem membandingkan `address` dengan `owner` | Jika sama (`toLowerCase()`), Panel Owner dirender. |
| 3 | Pemilik melihat saldo contract | Menampilkan hasil `useBalance` → `formatEther`. Tombol nonaktif bila saldo `0`. |
| 4 | Klik **Tarik Saldo (Withdraw)** | `writeContract({ functionName: "tarikSaldo" })`. |
| 5 | Konfirmasi di wallet | Status pending ditampilkan. |
| 6 | Sukses | Toast sukses; saldo contract kembali **0 ETH**; saldo wallet pemilik bertambah (dikurangi gas fee). |

---

## 3. Status UI Transaksi (State Machine)

| State | Sumber | Teks Tombol "Kirim Kopi" | Aksi UI |
|---|---|---|---|
| `idle` | Awal | "Kirim Kopi" | Form aktif jika valid |
| `walletBelumTerhubung` | `!isConnected` | "Hubungkan Wallet Terlebih Dahulu" | Tombol nonaktif |
| `jaringanSalah` | `chainId !== sepolia.id` | "Jaringan Salah — Ganti ke Sepolia" (tombol terpisah "Ganti ke Sepolia" juga tampil) | Form terkunci |
| `menungguWallet` | `isPending` | "Menunggu konfirmasi wallet..." | Input & tombol nonaktif |
| `pending` | `isConfirming` | "Menunggu konfirmasi jaringan (Pending)..." | Input & tombol nonaktif + spinner + tautan Etherscan |
| `sukses` | `isSuccess` | kembali ke "Kirim Kopi" | Toast sukses, form reset, refetch data |
| `gagal` | `writeError` / `receiptError` | kembali ke "Kirim Kopi" | Toast error + pesan inline, input dipertahankan agar bisa dicoba lagi |

---

## 4. Penanganan Edge Cases & Error UI

| # | Edge Case | Deteksi | Perilaku UI (Teks Bahasa Indonesia) |
|---|---|---|---|
| E1 | **Wallet belum terhubung** | `!isConnected` | Tombol nonaktif dengan teks "Hubungkan Wallet Terlebih Dahulu". Guestbook tetap dapat dibaca. |
| E2 | **Salah jaringan (bukan Sepolia)** | `chainId !== 11155111` | Banner "Jaringan salah. Silakan ganti ke Sepolia Testnet." + tombol **"Ganti ke Sepolia"** (`useSwitchChain`). RainbowKit juga menampilkan status jaringan salah pada `ConnectButton`. Form terkunci sampai jaringan sesuai. |
| E3 | **Nama kosong** | `name.trim() === ""` | Pesan inline "Nama tidak boleh kosong." Tombol nonaktif. |
| E4 | **Pesan kosong** | `message.trim() === ""` | Pesan inline "Pesan tidak boleh kosong." Tombol nonaktif. |
| E5 | **Nominal kosong / `<= 0` / bukan angka** | Regex + `parseEther(amount) <= 0n` | Pesan inline "Nominal ETH harus lebih dari 0." atau "Nominal ETH tidak valid. Gunakan angka, contoh: 0.002". Tombol nonaktif. |
| E6 | **Nominal memiliki >18 desimal** | Hitung digit di belakang titik | Pesan inline "Nominal maksimal 18 angka di belakang koma." |
| E7 | **User menolak transaksi** | `UserRejectedRequestError` (EIP-1193 kode `4001`) | Toast/pesan ramah: **"Transaksi dibatalkan oleh pengguna."** Aplikasi tetap berfungsi normal; input tidak hilang. |
| E8 | **Saldo Sepolia ETH tidak cukup** | Pra-cek `nominal > saldo wallet` dan `InsufficientFundsError` dari Viem | Peringatan: **"Saldo ETH Sepolia kamu tidak cukup untuk membayar tip + gas fee. Dapatkan ETH testnet dari faucet Sepolia."** |
| E9 | **Transaksi revert di on-chain** | `useWaitForTransactionReceipt` error | Toast error: "Transaksi gagal diproses di jaringan. Silakan coba lagi." |
| E10 | **Loading state pending** | `isPending` / `isConfirming` | Spinner pada tombol, input dikunci, mencegah double-submit. |
| E11 | **Daftar buku tamu gagal dimuat (RPC error)** | `isError` pada `useReadContract` | Pesan "Gagal memuat buku tamu." + tombol **"Coba Lagi"** (`refetch()`). |
| E12 | **Buku tamu kosong** | `memos.length === 0` | "Belum ada pesan. Jadilah yang pertama traktir Pakih kopi! ☕" |
| E13 | **Contract Address belum dikonfigurasi** | `!CONTRACT_ADDRESS` | Banner konfigurasi: "Alamat contract belum diatur. Periksa file .env.local." |
| E14 | **Owner membuka Withdraw saat saldo 0** | `balance.value === 0n` | Tombol "Tarik Saldo (Withdraw)" nonaktif + keterangan "Belum ada saldo untuk ditarik." |
| E15 | **Non-owner memanggil `tarikSaldo` langsung (di luar UI)** | Revert on-chain | Contract menolak dengan pesan "Hanya pemilik yang dapat menarik saldo". |
| E16 | **Wallet diganti/diputus saat transaksi berjalan** | Perubahan `address` | Panel Owner otomatis hilang jika bukan owner. |
| E17 | **Double-click tombol kirim** | `isPending \|\| isConfirming` | Tombol nonaktif selama transaksi berlangsung. |
| E18 | **Nama/pesan terlalu panjang** | `maxLength` pada input (50 / 280) | Input tidak menerima karakter tambahan; penghitung karakter ditampilkan. |

---

## 5. Matriks Visibilitas Komponen

| Kondisi | Header | TipForm | OwnerPanel | GuestbookList |
|---|---|---|---|---|
| Belum connect wallet | Tampil | Tampil (tombol nonaktif) | **Tidak dirender** | Tampil |
| Connect, jaringan salah | Tampil | Terkunci + tombol "Ganti ke Sepolia" | **Tidak dirender** | Tampil |
| Connect (Sepolia), bukan owner | Tampil | Aktif | **Tidak dirender** | Tampil |
| Connect (Sepolia), adalah owner | Tampil | Aktif | **Tampil** | Tampil |

---

## 6. Daftar Teks UI (Bahasa Indonesia)

| Kunci | Teks |
|---|---|
| Judul | Beliin Pakih Kopi |
| Deskripsi | Traktir Pakih secangkir kopi dan tinggalkan pesan abadi di blockchain Sepolia ☕ |
| Label nama | Nama |
| Label pesan | Pesan Dukungan |
| Label nominal | Pilih Jumlah Kopi |
| Label custom | Atau masukkan nominal sendiri (ETH) |
| Catatan permanen | Pesanmu akan tersimpan permanen di blockchain. |
| Tombol kirim | Kirim Kopi |
| Tombol belum connect | Hubungkan Wallet Terlebih Dahulu |
| Tombol ganti jaringan | Ganti ke Sepolia |
| Tombol menunggu wallet | Menunggu konfirmasi wallet... |
| Tombol pending | Menunggu konfirmasi jaringan (Pending)... |
| Toast sukses kirim | Kopi berhasil dikirim! Terima kasih ☕ |
| Toast sukses withdraw | Saldo berhasil ditarik ke wallet kamu! |
| Judul Owner Panel | Panel Pemilik |
| Tombol withdraw | Tarik Saldo (Withdraw) |
| Judul guestbook | Buku Tamu |
| Loading guestbook | Memuat buku tamu... |
| Kosong guestbook | Belum ada pesan. Jadilah yang pertama traktir Pakih kopi! ☕ |
| Error guestbook | Gagal memuat buku tamu. |
| Tombol retry | Coba Lagi |
