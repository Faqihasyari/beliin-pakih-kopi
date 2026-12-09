# Beliin Pakih Kopi

dApp satu halaman (*tip jar* & *on-chain guestbook*) di jaringan **Ethereum Sepolia Testnet**. Pengunjung dapat mengirim tip ETH Sepolia beserta nama dan pesan dukungan permanen langsung ke smart contract, sedangkan pemilik contract (`owner`) dapat memantau dan menarik saldo terkumpul.

## Fitur Utama

* **Connect Wallet (RainbowKit):** Menghubungkan wallet Web3 dan mendeteksi jaringan Sepolia secara otomatis.
* **Kirim Kopi (`TipForm`):** Pilihan nominal cepat (`0.001`, `0.003`, `0.005` ETH) atau nominal *custom* ETH, validasi input (nama maks 50 karakter, pesan maks 280 karakter), serta penanganan lengkap status transaksi (`idle`, menunggu wallet, pending + tautan Sepolia Etherscan, sukses, dan batal/error).
* **Buku Tamu On-Chain (`GuestbookList`):** Membaca riwayat memo langsung dari smart contract tanpa perlu *connect wallet*, diurutkan *newest first* dengan alamat disingkat (`0x1234...5678`) dan waktu lokal Indonesia.
* **Panel Pemilik (`OwnerPanel`):** Muncul secara kondisional hanya ketika wallet yang terhubung di Sepolia sama dengan alamat `owner` smart contract, lengkap dengan saldo contract dan tombol **Tarik Saldo (Withdraw)**.

## Tech Stack

* **Smart Contract:** Solidity `^0.8.20` (deploy via Remix IDE)
* **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
* **Web3 & State:** Wagmi v2, Viem, RainbowKit v2, TanStack React Query, `react-hot-toast`

## Smart Contract (Sepolia Testnet)

* **Jaringan:** Ethereum Sepolia Testnet (Chain ID: `11155111`)
* **Contract Address:** [`0x1B6CcEb532BEb17C239adAc7c2c8E05406F8d233`](https://sepolia.etherscan.io/address/0x1B6CcEb532BEb17C239adAc7c2c8E05406F8d233)
* **Sumber Contract:** [`contracts/BeliinPakihKopi.sol`](contracts/BeliinPakihKopi.sol)

## Struktur Folder

```text
beliin-pakih-kopi/
├── contracts/
│   └── BeliinPakihKopi.sol          # Smart contract Solidity (^0.8.20)
├── docs/
│   ├── 01-PRD.md                    # Product Requirements Document
│   ├── 02-USER-FLOW.md              # Alur pengguna & penanganan edge cases
│   ├── 03-CONTRACT-SPEC.md          # Spesifikasi smart contract & panduan Remix
│   ├── 04-FRONTEND-TECH.md          # Arsitektur frontend & pemetaan hooks Wagmi
│   └── Master Blueprint & Prompt - Beliin Pakih Kopi Web3.pdf
├── beliin-pakih-kopi/               # Aplikasi Next.js (App Router)
│   ├── .env.example                 # Templat environment variables (tanpa secret)
│   ├── package.json
│   └── src/
│       ├── app/                     # layout.tsx, page.tsx, globals.css
│       ├── components/              # Web3Providers, Header, TipForm, OwnerPanel, GuestbookList
│       ├── constants/               # CONTRACT_ADDRESS & CONTRACT_ABI
│       └── lib/                     # Utilitas format & parser error transaksi
├── .gitignore
└── README.md
```

## Instalasi & Menjalankan Secara Lokal

### Prasyarat

* Node.js 20+ dan npm
* Wallet browser (misalnya MetaMask) di jaringan **Ethereum Sepolia Testnet** dengan saldo Sepolia ETH
* Project ID dari [Reown / WalletConnect Cloud](https://cloud.reown.com)
* RPC URL Sepolia dari [Alchemy](https://www.alchemy.com/) (atau provider Sepolia lainnya)

### Langkah Menjalankan

1. **Masuk ke folder frontend dan pasang dependensi:**

   ```bash
   cd beliin-pakih-kopi
   npm install
   ```

2. **Siapkan environment variables:**

   Salin `.env.example` menjadi `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

   Lalu isi seluruh nilai pada `beliin-pakih-kopi/.env.local`:

   ```env
   NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=project_id_walletconnect_kamu
   NEXT_PUBLIC_SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/api_key_kamu
   NEXT_PUBLIC_CONTRACT_ADDRESS=0x1B6CcEb532BEb17C239adAc7c2c8E05406F8d233
   ```

3. **Jalankan server pengembangan:**

   ```bash
   npm run dev
   ```

   Buka `http://localhost:3000` di browser.
