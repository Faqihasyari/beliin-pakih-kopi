# 03 — Smart Contract Specification

## Beliin Pakih Kopi — `BeliinPakihKopi.sol`

---

## 1. Identitas File & Compiler

| Atribut | Nilai |
|---|---|
| Nama File | `BeliinPakihKopi.sol` |
| Nama Contract | `BeliinPakihKopi` |
| Lisensi | `SPDX-License-Identifier: MIT` |
| Compiler | `pragma solidity ^0.8.20;` |
| Jaringan Target | Ethereum Sepolia Testnet (Chain ID `11155111`) |
| Cara Deploy | Manual melalui Remix IDE |

---

## 2. Struktur Data & State Variables

### 2.1 `struct Memo`

| Properti | Tipe | Keterangan |
|---|---|---|
| `from` | `address` | Alamat wallet pengirim tip |
| `timestamp` | `uint256` | `block.timestamp` saat transaksi (detik, UNIX) |
| `name` | `string` | Nama pengirim |
| `message` | `string` | Pesan dukungan |
| `amount` | `uint256` | Nominal tip dalam **wei** (`msg.value`) |

### 2.2 State Variables

| Variabel | Tipe & Visibilitas | Keterangan |
|---|---|---|
| `owner` | `address payable public` | Diisi `payable(msg.sender)` di `constructor`. Getter otomatis `owner()` dipakai frontend. |
| `memos` | `Memo[] private` | Riwayat buku tamu. Dibaca lewat `getMemos()`. |

### 2.3 Event

```solidity
event NewMemo(address indexed from, uint256 timestamp, string name, string message, uint256 amount);
```

### 2.4 Modifier

| Modifier | Aturan |
|---|---|
| `onlyOwner` | `require(msg.sender == owner, "Hanya pemilik yang dapat menarik saldo");` |

---

## 3. Daftar Fungsi

| Fungsi | Visibilitas / Mutability | Parameter | Return | Akses |
|---|---|---|---|---|
| `constructor()` | — | — | — | Saat deploy |
| `beliKopi(string memory _name, string memory _message)` | `public payable` | `_name`, `_message` | — | Siapa pun |
| `tarikSaldo()` | `public` | — | — | Hanya `owner` (`onlyOwner`) |
| `getMemos()` | `public view` | — | `Memo[] memory` | Siapa pun |
| `owner()` *(getter otomatis)* | `public view` | — | `address` | Siapa pun |

### 3.1 `beliKopi`

Validasi berurutan:

1. `msg.value > 0` → pesan error `"Nominal tip harus lebih dari 0"`.
2. `bytes(_name).length > 0` → `"Nama tidak boleh kosong"`.
3. `bytes(_message).length > 0` → `"Pesan tidak boleh kosong"`.

Lalu: menyimpan `Memo` baru ke `memos` (`from = msg.sender`, `timestamp = block.timestamp`, `amount = msg.value`) dan memancarkan event `NewMemo`.

### 3.2 `tarikSaldo`

1. Dibatasi `onlyOwner`.
2. `require(address(this).balance > 0, "Saldo contract kosong");`
3. Mentransfer seluruh saldo ke `owner` dengan `call` dan memvalidasi hasilnya (`require(success, "Transfer gagal");`).

### 3.3 `getMemos`

Mengembalikan seluruh array `memos` agar dapat dibaca frontend. Frontend membalik urutan (reverse) untuk tampilan *newest first*.

---

## 4. Kode Solidity Lengkap

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title Beliin Pakih Kopi
/// @notice Tip jar sekaligus buku tamu on-chain di Sepolia Testnet
contract BeliinPakihKopi {
    // ------------------------------------------------------------------
    // Struktur Data
    // ------------------------------------------------------------------
    struct Memo {
        address from;
        uint256 timestamp;
        string name;
        string message;
        uint256 amount;
    }

    // ------------------------------------------------------------------
    // State Variables
    // ------------------------------------------------------------------
    address payable public owner;
    Memo[] private memos;

    // ------------------------------------------------------------------
    // Event
    // ------------------------------------------------------------------
    event NewMemo(
        address indexed from,
        uint256 timestamp,
        string name,
        string message,
        uint256 amount
    );

    // ------------------------------------------------------------------
    // Modifier
    // ------------------------------------------------------------------
    modifier onlyOwner() {
        require(msg.sender == owner, "Hanya pemilik yang dapat menarik saldo");
        _;
    }

    // ------------------------------------------------------------------
    // Constructor
    // ------------------------------------------------------------------
    constructor() {
        owner = payable(msg.sender);
    }

    // ------------------------------------------------------------------
    // Fungsi Write
    // ------------------------------------------------------------------

    /// @notice Kirim tip (ETH) beserta nama dan pesan dukungan
    /// @param _name Nama pengirim
    /// @param _message Pesan dukungan
    function beliKopi(string memory _name, string memory _message) public payable {
        require(msg.value > 0, "Nominal tip harus lebih dari 0");
        require(bytes(_name).length > 0, "Nama tidak boleh kosong");
        require(bytes(_message).length > 0, "Pesan tidak boleh kosong");

        memos.push(
            Memo({
                from: msg.sender,
                timestamp: block.timestamp,
                name: _name,
                message: _message,
                amount: msg.value
            })
        );

        emit NewMemo(msg.sender, block.timestamp, _name, _message, msg.value);
    }

    /// @notice Tarik seluruh saldo contract ke wallet owner
    function tarikSaldo() public onlyOwner {
        require(address(this).balance > 0, "Saldo contract kosong");

        (bool success, ) = owner.call{value: address(this).balance}("");
        require(success, "Transfer gagal");
    }

    // ------------------------------------------------------------------
    // Fungsi Read
    // ------------------------------------------------------------------

    /// @notice Ambil seluruh riwayat buku tamu
    function getMemos() public view returns (Memo[] memory) {
        return memos;
    }
}
```

---

## 5. Validasi Keamanan Dasar

| Aspek | Penanganan |
|---|---|
| Kontrol akses | `tarikSaldo` dibatasi modifier `onlyOwner`. |
| Validasi input | Nominal `> 0`, nama dan pesan tidak boleh kosong. |
| Reentrancy | `tarikSaldo` hanya mengirim ke `owner` (alamat tepercaya) dan tidak mengubah state setelah `call`, sehingga risiko reentrancy minimal. |
| Transfer ETH | Menggunakan `call` (bukan `transfer`/`send`) dengan pengecekan `success`. |
| ETH masuk tanpa fungsi | Contract tidak memiliki `receive()`/`fallback()`, sehingga ETH hanya bisa masuk lewat `beliKopi` (setiap tip pasti tercatat sebagai Memo). |
| Overflow | Solidity `^0.8.20` memiliki checked arithmetic bawaan. |
| Visibilitas data | `memos` bersifat `private` pada level Solidity, tetapi data on-chain tetap publik; akses baca resmi lewat `getMemos()`. |
| Batasan MVP | Tidak ada `transferOwnership`, batas panjang string, ataupun pagination (di luar ruang lingkup). Pembatasan panjang input dilakukan di frontend (nama 50 karakter, pesan 280 karakter). |

---

## 6. Kontrak Antarmuka dengan Frontend (ABI Ringkas)

Nama berikut **wajib identik** di `src/constants/contract.ts` (lihat `04-FRONTEND-TECH.md`).

| Elemen | Signature |
|---|---|
| Fungsi write (payable) | `beliKopi(string _name, string _message)` |
| Fungsi write | `tarikSaldo()` |
| Fungsi read | `getMemos() returns (Memo[])` |
| Getter | `owner() returns (address)` |
| Event | `NewMemo(address indexed from, uint256 timestamp, string name, string message, uint256 amount)` |
| Struct | `Memo { address from; uint256 timestamp; string name; string message; uint256 amount; }` |

### Pesan Revert & Padanannya di Frontend

| Pesan Revert (Solidity) | Pemicu | Penanganan di Frontend |
|---|---|---|
| `Nominal tip harus lebih dari 0` | `msg.value == 0` | Dicegah validasi frontend; fallback pesan error umum |
| `Nama tidak boleh kosong` | `_name` kosong | Dicegah validasi frontend |
| `Pesan tidak boleh kosong` | `_message` kosong | Dicegah validasi frontend |
| `Hanya pemilik yang dapat menarik saldo` | Non-owner memanggil `tarikSaldo` | Panel Owner tidak dirender untuk non-owner |
| `Saldo contract kosong` | Saldo `0` saat `tarikSaldo` | Tombol Withdraw dinonaktifkan saat saldo `0` |
| `Transfer gagal` | `call` ke owner gagal | Toast error umum |

---

## 7. Panduan Deployment di Remix IDE

### Prasyarat

- Ekstensi **MetaMask** terpasang di browser.
- Jaringan MetaMask diset ke **Sepolia Testnet**.
- Saldo **Sepolia ETH** cukup untuk gas fee (dapatkan dari faucet Sepolia, misalnya Google Cloud Web3 Faucet atau Alchemy Sepolia Faucet).

### Langkah-langkah

1. **Buka Remix IDE** di `https://remix.ethereum.org`.
2. Di panel **File Explorer**, buat file baru `contracts/BeliinPakihKopi.sol`, lalu tempel kode Solidity dari bagian 4.
3. Buka tab **Solidity Compiler**:
   - Pilih versi compiler **0.8.20** atau lebih baru (`0.8.x` yang kompatibel dengan `^0.8.20`).
   - Klik **Compile BeliinPakihKopi.sol**. Pastikan muncul tanda centang hijau tanpa error.
4. Buka tab **Deploy & Run Transactions**:
   - Pada **ENVIRONMENT**, pilih **Injected Provider - MetaMask**.
   - MetaMask akan meminta izin koneksi; setujui. Pastikan label jaringan di Remix menunjukkan **Custom (11155111) network** (Sepolia).
   - Pada **CONTRACT**, pilih **BeliinPakihKopi**.
5. Klik **Deploy** dan konfirmasi transaksi di MetaMask. Tunggu hingga transaksi terkonfirmasi.
6. Setelah sukses, contract muncul di bagian **Deployed Contracts**. Klik ikon **copy** di sebelah nama contract untuk menyalin **Contract Address** (format `0x...`).
7. **Salin ABI**: kembali ke tab **Solidity Compiler**, lalu di bagian bawah klik ikon **ABI** (copy) untuk menyalin ABI JSON.
8. **Integrasi ke frontend**:
   - Isi `NEXT_PUBLIC_CONTRACT_ADDRESS` di `.env.local` dengan Contract Address.
   - Tempel ABI ke `src/constants/contract.ts` sebagai `CONTRACT_ABI` (gunakan `as const`).
9. **Uji coba di Remix (opsional)** pada bagian Deployed Contracts:
   - `beliKopi`: isi kolom **VALUE** (misalnya `1` dengan satuan `Finney` = 0.001 ETH), isi `_name` dan `_message`, lalu klik **transact**.
   - `getMemos`: klik untuk melihat daftar memo.
   - `owner`: pastikan alamat sama dengan wallet deployer.
10. **Verifikasi di Etherscan (opsional)**: buka `https://sepolia.etherscan.io/address/<CONTRACT_ADDRESS>` untuk memastikan transaksi deploy tercatat.

> **Catatan:** Wallet yang melakukan deploy otomatis menjadi `owner`. Gunakan wallet yang sama saat menguji Panel Withdraw di frontend. Jika contract di-deploy ulang, Contract Address berubah dan `.env.local` wajib diperbarui; riwayat memo contract lama tidak ikut pindah.
