# 04 — Frontend Architecture & Technical Guide

## Beliin Pakih Kopi — Next.js + Wagmi + RainbowKit

Dokumen ini adalah panduan implementasi bagi AI Coding Agent (Antigravity). Seluruh nama fungsi, event, dan tipe data **harus identik** dengan `03-CONTRACT-SPEC.md`.

---

## 1. Tech Stack & Dependensi

| Paket | Fungsi |
|---|---|
| `next` (App Router) + `react` | Framework frontend |
| `typescript` | Type safety |
| `tailwindcss` | Styling |
| `wagmi` (v2) | React hooks untuk Ethereum |
| `viem` | Library low-level (`parseEther`, `formatEther`, error types) |
| `@rainbow-me/rainbowkit` | UI Connect Wallet |
| `@tanstack/react-query` | Data fetching/caching (dibutuhkan Wagmi v2) |
| `react-hot-toast` | Notifikasi toast (tambahan di luar daftar blueprint) |

### Inisialisasi Proyek

```bash
npx create-next-app@latest beliin-pakih-kopi --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd beliin-pakih-kopi
npm install wagmi viem @rainbow-me/rainbowkit @tanstack/react-query react-hot-toast
```

---

## 2. Struktur Direktori

```
beliin-pakih-kopi/
├── .env.local
└── src/
    ├── app/
    │   ├── layout.tsx            # Pembungkus Web3Providers
    │   └── page.tsx              # Halaman utama Beliin Pakih Kopi
    ├── components/
    │   ├── Web3Providers.tsx     # WagmiProvider, QueryClientProvider, RainbowKitProvider, Toaster
    │   ├── Header.tsx            # Judul aplikasi & ConnectButton RainbowKit
    │   ├── TipForm.tsx           # Form nama, pesan, pilihan cepat kopi, & writeContract (beliKopi)
    │   ├── OwnerPanel.tsx        # Panel withdraw kondisional (hanya owner)
    │   └── GuestbookList.tsx     # Daftar memo on-chain (getMemos + formatEther)
    ├── constants/
    │   └── contract.ts           # CONTRACT_ADDRESS & CONTRACT_ABI (dari Remix IDE)
    └── lib/
        └── utils.ts              # Helper: shortenAddress, formatTimestamp, validateAmount, parseTxError
```

> `src/lib/utils.ts` adalah satu-satunya tambahan di luar struktur blueprint, dipakai bersama oleh `TipForm`, `OwnerPanel`, dan `GuestbookList` agar tidak ada duplikasi kode.

---

## 3. Environment Variables (`.env.local`)

```bash
# Dari Reown (WalletConnect) Cloud: https://cloud.reown.com
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=isi_project_id_kamu

# Dari Alchemy (App di jaringan Ethereum Sepolia)
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/isi_api_key_kamu

# Alamat hasil deploy Remix IDE
NEXT_PUBLIC_CONTRACT_ADDRESS=0xisi_alamat_contract_kamu
```

| Variabel | Dipakai di | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | `Web3Providers.tsx` | `projectId` pada `getDefaultConfig` |
| `NEXT_PUBLIC_SEPOLIA_RPC_URL` | `Web3Providers.tsx` | Transport `http(...)` untuk `sepolia` |
| `NEXT_PUBLIC_CONTRACT_ADDRESS` | `constants/contract.ts` | Diekspor sebagai `CONTRACT_ADDRESS` |

> `.env.local` sudah masuk `.gitignore` secara default pada Next.js. Restart `npm run dev` setiap kali env diubah. Semua variabel berawalan `NEXT_PUBLIC_` terlihat di browser, jadi jangan simpan secret apa pun di sini (API key Alchemy sebaiknya dibatasi ke domain aplikasi di dashboard Alchemy).

---

## 4. Lokasi Penyimpanan ABI & Contract Address

### `src/constants/contract.ts`

```ts
export const CONTRACT_ADDRESS = process.env
  .NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`;

export const CONTRACT_ABI = [
  {
    inputs: [],
    stateMutability: "nonpayable",
    type: "constructor",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "from", type: "address" },
      { indexed: false, internalType: "uint256", name: "timestamp", type: "uint256" },
      { indexed: false, internalType: "string", name: "name", type: "string" },
      { indexed: false, internalType: "string", name: "message", type: "string" },
      { indexed: false, internalType: "uint256", name: "amount", type: "uint256" },
    ],
    name: "NewMemo",
    type: "event",
  },
  {
    inputs: [
      { internalType: "string", name: "_name", type: "string" },
      { internalType: "string", name: "_message", type: "string" },
    ],
    name: "beliKopi",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [],
    name: "getMemos",
    outputs: [
      {
        components: [
          { internalType: "address", name: "from", type: "address" },
          { internalType: "uint256", name: "timestamp", type: "uint256" },
          { internalType: "string", name: "name", type: "string" },
          { internalType: "string", name: "message", type: "string" },
          { internalType: "uint256", name: "amount", type: "uint256" },
        ],
        internalType: "struct BeliinPakihKopi.Memo[]",
        name: "",
        type: "tuple[]",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "owner",
    outputs: [{ internalType: "address payable", name: "", type: "address" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "tarikSaldo",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
] as const;
```

> Jika contract di-deploy ulang, ganti `NEXT_PUBLIC_CONTRACT_ADDRESS` dan, bila ada perubahan kode, tempel ulang ABI terbaru dari Remix. Suffix `as const` wajib agar Wagmi/Viem menghasilkan tipe yang akurat.

---

## 5. Konfigurasi Wagmi + RainbowKit (Sepolia)

### `src/components/Web3Providers.tsx`

```tsx
"use client";

import "@rainbow-me/rainbowkit/styles.css";

import { ReactNode, useState } from "react";
import { WagmiProvider, http } from "wagmi";
import { sepolia } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RainbowKitProvider, getDefaultConfig } from "@rainbow-me/rainbowkit";
import { Toaster } from "react-hot-toast";

const config = getDefaultConfig({
  appName: "Beliin Pakih Kopi",
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID as string,
  chains: [sepolia],
  transports: {
    [sepolia.id]: http(process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL),
  },
  ssr: true,
});

export default function Web3Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider locale="id-ID" initialChain={sepolia}>
          {children}
          <Toaster position="top-center" />
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
```

> Karena `chains` hanya berisi `sepolia`, RainbowKit otomatis menampilkan tombol jaringan salah pada `ConnectButton` bila wallet berada di chain lain.

### `src/app/layout.tsx`

```tsx
import type { Metadata } from "next";
import "./globals.css";
import Web3Providers from "@/components/Web3Providers";

export const metadata: Metadata = {
  title: "Beliin Pakih Kopi",
  description:
    "Tip jar & buku tamu on-chain di Ethereum Sepolia Testnet. Traktir Pakih secangkir kopi!",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-amber-50 text-stone-800 antialiased">
        <Web3Providers>{children}</Web3Providers>
      </body>
    </html>
  );
}
```

### `src/app/page.tsx`

```tsx
import Header from "@/components/Header";
import TipForm from "@/components/TipForm";
import OwnerPanel from "@/components/OwnerPanel";
import GuestbookList from "@/components/GuestbookList";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <Header />
      <TipForm />
      <OwnerPanel />
      <GuestbookList />
    </main>
  );
}
```

> `OwnerPanel` merender `null` sendiri bila pengguna bukan owner, sehingga `page.tsx` tetap sederhana.

---

## 6. Helper Bersama

### `src/lib/utils.ts`

```ts
import {
  BaseError,
  InsufficientFundsError,
  UserRejectedRequestError,
  parseEther,
} from "viem";

export const BATAS_NAMA = 50;
export const BATAS_PESAN = 280;

export const PESAN_DIBATALKAN = "Transaksi dibatalkan oleh pengguna.";
export const PESAN_SALDO_KURANG =
  "Saldo ETH Sepolia kamu tidak cukup untuk membayar tip + gas fee. Dapatkan ETH testnet dari faucet Sepolia.";
export const PESAN_GAGAL_UMUM =
  "Transaksi gagal diproses di jaringan. Silakan coba lagi.";

/** 0x1234567890abcdef... → 0x1234...cdef */
export function shortenAddress(address: string): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/** Timestamp UNIX (detik, bigint) → teks tanggal & jam lokal Indonesia */
export function formatTimestamp(timestamp: bigint): string {
  return new Date(Number(timestamp) * 1000).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export type HasilValidasiNominal = {
  valid: boolean;
  pesan: string | null;
  nilaiWei: bigint | null;
};

/** Validasi nominal ETH dari input teks. Menerima koma sebagai pemisah desimal. */
export function validateAmount(input: string): HasilValidasiNominal {
  const teks = input.trim().replace(",", ".");

  if (teks === "") {
    return { valid: false, pesan: "Nominal ETH harus lebih dari 0.", nilaiWei: null };
  }

  if (!/^\d+(\.\d+)?$/.test(teks)) {
    return {
      valid: false,
      pesan: "Nominal ETH tidak valid. Gunakan angka, contoh: 0.002",
      nilaiWei: null,
    };
  }

  const desimal = teks.split(".")[1] ?? "";
  if (desimal.length > 18) {
    return {
      valid: false,
      pesan: "Nominal maksimal 18 angka di belakang koma.",
      nilaiWei: null,
    };
  }

  const nilaiWei = parseEther(teks);
  if (nilaiWei <= 0n) {
    return { valid: false, pesan: "Nominal ETH harus lebih dari 0.", nilaiWei: null };
  }

  return { valid: true, pesan: null, nilaiWei };
}

/** Mengubah error Wagmi/Viem menjadi pesan ramah berbahasa Indonesia. */
export function parseTxError(error: unknown): string {
  if (error instanceof BaseError) {
    if (error.walk((e) => e instanceof UserRejectedRequestError)) {
      return PESAN_DIBATALKAN;
    }
    if (error.walk((e) => e instanceof InsufficientFundsError)) {
      return PESAN_SALDO_KURANG;
    }
  }

  const mentah = (
    error instanceof Error ? error.message : String(error)
  ).toLowerCase();

  if (
    mentah.includes("user rejected") ||
    mentah.includes("user denied") ||
    mentah.includes("rejected the request")
  ) {
    return PESAN_DIBATALKAN;
  }

  if (mentah.includes("insufficient funds")) {
    return PESAN_SALDO_KURANG;
  }

  if (mentah.includes("hanya pemilik")) {
    return "Hanya pemilik contract yang dapat menarik saldo.";
  }

  if (mentah.includes("saldo contract kosong")) {
    return "Belum ada saldo untuk ditarik.";
  }

  return PESAN_GAGAL_UMUM;
}
```

---

## 7. Komponen UI

### `src/components/Header.tsx`

```tsx
"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function Header() {
  return (
    <header className="flex flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
      <div>
        <h1 className="text-3xl font-bold text-amber-900">☕ Beliin Pakih Kopi</h1>
        <p className="mt-1 text-sm text-stone-600">
          Traktir Pakih secangkir kopi dan tinggalkan pesan abadi di blockchain Sepolia ☕
        </p>
      </div>
      <ConnectButton
        label="Connect Wallet"
        accountStatus="address"
        chainStatus="icon"
        showBalance={false}
      />
    </header>
  );
}
```

### `src/components/TipForm.tsx`

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import {
  useAccount,
  useBalance,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import { useQueryClient } from "@tanstack/react-query";
import { parseEther } from "viem";
import toast from "react-hot-toast";
import { CONTRACT_ABI, CONTRACT_ADDRESS } from "@/constants/contract";
import {
  BATAS_NAMA,
  BATAS_PESAN,
  PESAN_SALDO_KURANG,
  parseTxError,
  validateAmount,
} from "@/lib/utils";

const PILIHAN_KOPI = [
  { label: "1 Kopi", nilai: "0.001" },
  { label: "3 Kopi", nilai: "0.003" },
  { label: "5 Kopi", nilai: "0.005" },
] as const;

export default function TipForm() {
  const { address, isConnected, chainId } = useAccount();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [amount, setAmount] = useState("");
  const [pilihanCepat, setPilihanCepat] = useState<string | null>(null);
  const [touched, setTouched] = useState({ name: false, message: false, amount: false });
  const [pesanError, setPesanError] = useState<string | null>(null);

  const {
    writeContract,
    data: hash,
    isPending,
    error: writeError,
    reset,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
    error: receiptError,
  } = useWaitForTransactionReceipt({ hash });

  const { data: saldoWallet } = useBalance({
    address,
    chainId: sepolia.id,
    query: { enabled: isConnected },
  });

  const hashDitangani = useRef<string | null>(null);

  const isWrongNetwork = isConnected && chainId !== sepolia.id;
  const isBusy = isPending || isConfirming;
  const contractTerkonfigurasi = Boolean(CONTRACT_ADDRESS);

  // Validasi
  const namaError = name.trim() === "" ? "Nama tidak boleh kosong." : null;
  const pesanKosongError = message.trim() === "" ? "Pesan tidak boleh kosong." : null;
  const hasilNominal = validateAmount(amount);

  const saldoTidakCukup =
    hasilNominal.valid &&
    hasilNominal.nilaiWei !== null &&
    saldoWallet !== undefined &&
    hasilNominal.nilaiWei > saldoWallet.value;

  const formValid =
    !namaError && !pesanKosongError && hasilNominal.valid && !saldoTidakCukup;

  // Sukses transaksi
  useEffect(() => {
    if (isSuccess && hash && hashDitangani.current !== hash) {
      hashDitangani.current = hash;
      toast.success("Kopi berhasil dikirim! Terima kasih ☕");
      setName("");
      setMessage("");
      setAmount("");
      setPilihanCepat(null);
      setTouched({ name: false, message: false, amount: false });
      setPesanError(null);
      // Refetch getMemos, saldo contract, dan saldo wallet tanpa reload halaman
      queryClient.invalidateQueries();
      reset();
    }
  }, [isSuccess, hash, queryClient, reset]);

  // Error saat mengirim (ditolak user, saldo kurang, dll.)
  useEffect(() => {
    if (writeError) {
      const teks = parseTxError(writeError);
      setPesanError(teks);
      toast.error(teks);
    }
  }, [writeError]);

  // Error saat menunggu receipt (revert on-chain)
  useEffect(() => {
    if (receiptError) {
      const teks = parseTxError(receiptError);
      setPesanError(teks);
      toast.error(teks);
    }
  }, [receiptError]);

  function pilihKopi(nilai: string) {
    setPilihanCepat(nilai);
    setAmount(nilai);
    setTouched((t) => ({ ...t, amount: true }));
  }

  function ubahNominal(nilai: string) {
    setPilihanCepat(null);
    setAmount(nilai);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formValid || hasilNominal.nilaiWei === null || isBusy) return;
    if (!isConnected || isWrongNetwork || !contractTerkonfigurasi) return;

    setPesanError(null);
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "beliKopi",
      args: [name.trim(), message.trim()],
      value: parseEther(amount.trim().replace(",", ".")),
      chainId: sepolia.id,
    });
  }

  function teksTombol(): string {
    if (!isConnected) return "Hubungkan Wallet Terlebih Dahulu";
    if (isWrongNetwork) return "Jaringan Salah — Ganti ke Sepolia";
    if (isPending) return "Menunggu konfirmasi wallet...";
    if (isConfirming) return "Menunggu konfirmasi jaringan (Pending)...";
    return "Kirim Kopi";
  }

  const tombolNonaktif =
    !isConnected ||
    isWrongNetwork ||
    isBusy ||
    !formValid ||
    !contractTerkonfigurasi;

  return (
    <section className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-xl font-semibold text-amber-900">Kirim Kopi untuk Pakih</h2>

      {!contractTerkonfigurasi && (
        <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Alamat contract belum diatur. Periksa file .env.local.
        </p>
      )}

      {isWrongNetwork && (
        <div className="mb-4 flex flex-col gap-2 rounded-lg bg-orange-50 p-3 text-sm text-orange-800 sm:flex-row sm:items-center sm:justify-between">
          <span>Jaringan salah. Silakan ganti ke Sepolia Testnet.</span>
          <button
            type="button"
            onClick={() => switchChain({ chainId: sepolia.id })}
            disabled={isSwitching}
            className="rounded-lg bg-orange-600 px-3 py-1.5 font-medium text-white hover:bg-orange-700 disabled:opacity-60"
          >
            {isSwitching ? "Mengganti..." : "Ganti ke Sepolia"}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <fieldset disabled={isBusy || isWrongNetwork} className="flex flex-col gap-4 disabled:opacity-70">
          {/* Nama */}
          <div>
            <label htmlFor="nama" className="mb-1 block text-sm font-medium">
              Nama
            </label>
            <input
              id="nama"
              type="text"
              value={name}
              maxLength={BATAS_NAMA}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, name: true }))}
              placeholder="Nama kamu"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none focus:border-amber-500"
            />
            <div className="mt-1 flex justify-between text-xs">
              <span className="text-red-600">{touched.name ? namaError : ""}</span>
              <span className="text-stone-400">
                {name.length}/{BATAS_NAMA}
              </span>
            </div>
          </div>

          {/* Pesan */}
          <div>
            <label htmlFor="pesan" className="mb-1 block text-sm font-medium">
              Pesan Dukungan
            </label>
            <textarea
              id="pesan"
              rows={3}
              value={message}
              maxLength={BATAS_PESAN}
              onChange={(e) => setMessage(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, message: true }))}
              placeholder="Tulis pesan dukunganmu..."
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none focus:border-amber-500"
            />
            <div className="mt-1 flex justify-between text-xs">
              <span className="text-red-600">{touched.message ? pesanKosongError : ""}</span>
              <span className="text-stone-400">
                {message.length}/{BATAS_PESAN}
              </span>
            </div>
          </div>

          {/* Pilihan cepat */}
          <div>
            <span className="mb-1 block text-sm font-medium">Pilih Jumlah Kopi</span>
            <div className="grid grid-cols-3 gap-2">
              {PILIHAN_KOPI.map((opsi) => {
                const aktif = pilihanCepat === opsi.nilai;
                return (
                  <button
                    key={opsi.nilai}
                    type="button"
                    onClick={() => pilihKopi(opsi.nilai)}
                    className={`rounded-lg border px-2 py-2 text-sm font-medium transition ${
                      aktif
                        ? "border-amber-600 bg-amber-600 text-white"
                        : "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                    }`}
                  >
                    <div>☕ {opsi.label}</div>
                    <div className="text-xs opacity-80">{opsi.nilai} ETH</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nominal custom */}
          <div>
            <label htmlFor="nominal" className="mb-1 block text-sm font-medium">
              Atau masukkan nominal sendiri (ETH)
            </label>
            <input
              id="nominal"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => ubahNominal(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, amount: true }))}
              placeholder="0.002"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 outline-none focus:border-amber-500"
            />
            <p className="mt-1 text-xs text-red-600">
              {touched.amount ? hasilNominal.pesan : ""}
            </p>
            {saldoTidakCukup && (
              <p className="mt-1 text-xs text-red-600">{PESAN_SALDO_KURANG}</p>
            )}
          </div>
        </fieldset>

        <p className="text-xs text-stone-500">
          Pesanmu akan tersimpan permanen di blockchain.
        </p>

        {pesanError && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{pesanError}</p>
        )}

        <button
          type="submit"
          disabled={tombolNonaktif}
          className="flex items-center justify-center gap-2 rounded-lg bg-amber-700 px-4 py-3 font-semibold text-white transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500"
        >
          {isBusy && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          )}
          {teksTombol()}
        </button>

        {hash && isConfirming && (
          <a
            href={`https://sepolia.etherscan.io/tx/${hash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-center text-sm text-amber-700 underline"
          >
            Lihat transaksi di Sepolia Etherscan
          </a>
        )}
      </form>
    </section>
  );
}
```

### `src/components/OwnerPanel.tsx`

```tsx
"use client";

import { useEffect, useRef } from "react";
import {
  useAccount,
  useBalance,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import { sepolia } from "wagmi/chains";
import { useQueryClient } from "@tanstack/react-query";
import { formatEther } from "viem";
import toast from "react-hot-toast";
import { CONTRACT_ABI, CONTRACT_ADDRESS } from "@/constants/contract";
import { parseTxError } from "@/lib/utils";

export default function OwnerPanel() {
  const { address, isConnected, chainId } = useAccount();
  const queryClient = useQueryClient();

  const { data: ownerAddress } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "owner",
    chainId: sepolia.id,
  });

  const { data: saldoContract, refetch: refetchSaldo } = useBalance({
    address: CONTRACT_ADDRESS,
    chainId: sepolia.id,
    query: { refetchInterval: 15_000 },
  });

  const {
    writeContract,
    data: hash,
    isPending,
    error: writeError,
    reset,
  } = useWriteContract();

  const {
    isLoading: isConfirming,
    isSuccess,
    error: receiptError,
  } = useWaitForTransactionReceipt({ hash });

  const hashDitangani = useRef<string | null>(null);

  useEffect(() => {
    if (isSuccess && hash && hashDitangani.current !== hash) {
      hashDitangani.current = hash;
      toast.success("Saldo berhasil ditarik ke wallet kamu!");
      refetchSaldo();
      queryClient.invalidateQueries();
      reset();
    }
  }, [isSuccess, hash, refetchSaldo, queryClient, reset]);

  useEffect(() => {
    if (writeError) toast.error(parseTxError(writeError));
  }, [writeError]);

  useEffect(() => {
    if (receiptError) toast.error(parseTxError(receiptError));
  }, [receiptError]);

  const isOwner =
    isConnected &&
    !!address &&
    !!ownerAddress &&
    address.toLowerCase() === ownerAddress.toLowerCase();

  // Panel tidak dirender sama sekali untuk non-owner
  if (!isOwner) return null;

  const nilaiSaldo = saldoContract?.value ?? 0n;
  const isWrongNetwork = chainId !== sepolia.id;
  const isBusy = isPending || isConfirming;
  const tombolNonaktif = isBusy || isWrongNetwork || nilaiSaldo === 0n;

  function handleWithdraw() {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "tarikSaldo",
      chainId: sepolia.id,
    });
  }

  function teksTombol(): string {
    if (isPending) return "Menunggu konfirmasi wallet...";
    if (isConfirming) return "Menunggu konfirmasi jaringan (Pending)...";
    return "Tarik Saldo (Withdraw)";
  }

  return (
    <section className="rounded-2xl border-2 border-dashed border-amber-400 bg-amber-100 p-5">
      <h2 className="text-xl font-semibold text-amber-900">Panel Pemilik</h2>
      <p className="mt-1 text-sm text-stone-600">Total saldo di dalam contract:</p>
      <p className="my-2 text-3xl font-bold text-amber-900">
        {formatEther(nilaiSaldo)} ETH
      </p>

      {isWrongNetwork && (
        <p className="mb-2 text-sm text-orange-700">
          Jaringan salah. Silakan ganti ke Sepolia Testnet.
        </p>
      )}
      {nilaiSaldo === 0n && (
        <p className="mb-2 text-sm text-stone-500">Belum ada saldo untuk ditarik.</p>
      )}

      <button
        type="button"
        onClick={handleWithdraw}
        disabled={tombolNonaktif}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-800 px-4 py-3 font-semibold text-white transition hover:bg-amber-900 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500"
      >
        {isBusy && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        )}
        {teksTombol()}
      </button>
    </section>
  );
}
```

### `src/components/GuestbookList.tsx`

```tsx
"use client";

import { useReadContract } from "wagmi";
import { sepolia } from "wagmi/chains";
import { formatEther } from "viem";
import { CONTRACT_ABI, CONTRACT_ADDRESS } from "@/constants/contract";
import { formatTimestamp, shortenAddress } from "@/lib/utils";

export default function GuestbookList() {
  const {
    data: memos,
    isLoading,
    isError,
    refetch,
  } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "getMemos",
    chainId: sepolia.id,
    query: {
      enabled: Boolean(CONTRACT_ADDRESS),
      refetchInterval: 15_000,
    },
  });

  // Newest first: salin array lalu balik urutannya
  const daftar = memos
    ? memos.map((memo, index) => ({ ...memo, id: index })).reverse()
    : [];

  return (
    <section className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-xl font-semibold text-amber-900">Buku Tamu</h2>

      {!CONTRACT_ADDRESS && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Alamat contract belum diatur. Periksa file .env.local.
        </p>
      )}

      {CONTRACT_ADDRESS && isLoading && (
        <p className="animate-pulse text-sm text-stone-500">Memuat buku tamu...</p>
      )}

      {CONTRACT_ADDRESS && isError && (
        <div className="flex flex-col items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <span>Gagal memuat buku tamu.</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-lg bg-red-600 px-3 py-1.5 font-medium text-white hover:bg-red-700"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {CONTRACT_ADDRESS && !isLoading && !isError && daftar.length === 0 && (
        <p className="text-sm text-stone-500">
          Belum ada pesan. Jadilah yang pertama traktir Pakih kopi! ☕
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {daftar.map((memo) => (
          <li
            key={`${memo.from}-${memo.timestamp}-${memo.id}`}
            className="rounded-xl border border-amber-100 bg-amber-50 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-1">
              <div>
                <span className="font-semibold text-amber-900">{memo.name}</span>{" "}
                <span className="text-xs text-stone-500">
                  ({shortenAddress(memo.from)})
                </span>
              </div>
              <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-medium text-amber-900">
                ☕ {formatEther(memo.amount)} ETH
              </span>
            </div>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-stone-700">
              {memo.message}
            </p>
            <p className="mt-2 text-xs text-stone-400">
              {formatTimestamp(memo.timestamp)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

---

## 8. Pemetaan Hooks Web3

### 8.1 Tabel Pemetaan Hook ↔ Fungsi Contract ↔ Komponen

| Hook (Wagmi v2) | Fungsi / Data Contract | Komponen | Keterangan |
|---|---|---|---|
| `useAccount` | — (`address`, `isConnected`, `chainId`) | `TipForm`, `OwnerPanel` | Status koneksi wallet & chain wallet |
| `useSwitchChain` | — | `TipForm` | Tombol "Ganti ke Sepolia" |
| `useReadContract` | `getMemos()` | `GuestbookList` | Mengambil seluruh memo; dibalik untuk newest first |
| `useReadContract` | `owner()` | `OwnerPanel` | Pembanding `address === ownerAddress` |
| `useBalance` | Saldo ETH di `CONTRACT_ADDRESS` | `OwnerPanel` | Total saldo contract; ditampilkan lewat `formatEther` |
| `useBalance` | Saldo ETH wallet pengguna | `TipForm` | Pra-cek saldo untuk peringatan saldo tidak cukup |
| `useWriteContract` | `beliKopi(_name, _message)` + `value: parseEther(amount)` | `TipForm` | Mengirim tip; mengembalikan `hash`, `isPending`, `error` |
| `useWriteContract` | `tarikSaldo()` | `OwnerPanel` | Withdraw seluruh saldo ke owner |
| `useWaitForTransactionReceipt` | Receipt dari `hash` | `TipForm`, `OwnerPanel` | `isLoading` → status Pending; `isSuccess` → toast + refetch |
| `useQueryClient().invalidateQueries()` | Semua query Wagmi aktif | `TipForm`, `OwnerPanel` | Memicu refetch `getMemos`, saldo contract, dan saldo wallet |

### 8.2 Pola Refetch Setelah Transaksi Sukses

Sesuai blueprint, setelah `isSuccess` dari `useWaitForTransactionReceipt` bernilai `true`, data `getMemos` dan `useBalance` wajib diperbarui tanpa reload halaman. Karena `TipForm`, `OwnerPanel`, dan `GuestbookList` adalah komponen terpisah, pembaruan dilakukan lewat `queryClient.invalidateQueries()` dari `@tanstack/react-query`, yang menjalankan `refetch()` pada seluruh query Wagmi yang sedang aktif (`getMemos`, `owner`, saldo contract, saldo wallet). `OwnerPanel` juga memanggil `refetchSaldo()` secara langsung setelah withdraw. Sebagai pengaman tambahan, `GuestbookList` dan `useBalance` pada `OwnerPanel` memakai `refetchInterval: 15_000` agar tip dari pengunjung lain ikut muncul otomatis.

### 8.3 Konsistensi Nama dengan Smart Contract

| Contract (`03-CONTRACT-SPEC.md`) | Frontend (`contract.ts` / hooks) |
|---|---|
| `beliKopi(string _name, string _message)` payable | `functionName: "beliKopi"`, `args: [name, message]`, `value: parseEther(amount)` |
| `tarikSaldo()` | `functionName: "tarikSaldo"` |
| `getMemos() returns (Memo[])` | `functionName: "getMemos"` |
| `owner()` | `functionName: "owner"` |
| `Memo { from, timestamp, name, message, amount }` | Properti yang dibaca di `GuestbookList`: `memo.from`, `memo.timestamp`, `memo.name`, `memo.message`, `memo.amount` |
| `event NewMemo(...)` | Ada di ABI; tidak dipakai langsung pada MVP (data dibaca lewat `getMemos`) |

---

## 9. Rencana Implementasi Bertahap untuk AI Coding Agent

| Tahap | Tugas | Berkas | Verifikasi |
|---|---|---|---|
| 1 | Inisialisasi proyek & install dependensi | `package.json` | `npm run dev` berjalan |
| 2 | Isi env & konstanta contract | `.env.local`, `constants/contract.ts` | `CONTRACT_ADDRESS` terbaca di browser |
| 3 | Provider & layout | `Web3Providers.tsx`, `layout.tsx` | Halaman terbuka tanpa error hydration |
| 4 | Header + Connect Wallet | `Header.tsx` | Modal RainbowKit terbuka, wallet terhubung |
| 5 | Guestbook (read) | `GuestbookList.tsx`, `utils.ts` | Memo uji dari Remix tampil, newest first |
| 6 | Form tip (write) | `TipForm.tsx` | Tip terkirim, toast muncul, memo baru tampil tanpa reload |
| 7 | Panel owner (write) | `OwnerPanel.tsx` | Muncul hanya untuk wallet deployer; withdraw mengosongkan saldo |
| 8 | Uji edge case | Semua | Lulus seluruh E1–E18 pada `02-USER-FLOW.md` |

---

## 10. Checklist Pengujian Manual

- [ ] Buka halaman tanpa wallet: guestbook tampil, tombol kirim bertuliskan "Hubungkan Wallet Terlebih Dahulu".
- [ ] Connect wallet di Ethereum Mainnet: muncul banner jaringan salah dan tombol "Ganti ke Sepolia"; form terkunci.
- [ ] Ganti ke Sepolia: form aktif.
- [ ] Nama/pesan kosong atau nominal `0`/`abc`/`-1`: tombol nonaktif dan pesan inline tampil.
- [ ] Klik "1 Kopi": nominal terisi `0.001`; ketik nominal custom: pilihan cepat tidak lagi aktif.
- [ ] Tolak transaksi di MetaMask: tampil "Transaksi dibatalkan oleh pengguna."
- [ ] Nominal lebih besar dari saldo wallet: tampil peringatan saldo tidak cukup.
- [ ] Kirim tip berhasil: status Pending tampil, toast sukses muncul, form direset, memo baru di paling atas.
- [ ] Wallet non-owner: Panel Pemilik tidak ada di DOM.
- [ ] Wallet owner: Panel Pemilik tampil dengan saldo contract benar; withdraw mengembalikan saldo ke `0 ETH`.
- [ ] Kosongkan `NEXT_PUBLIC_CONTRACT_ADDRESS`: banner konfigurasi tampil, aplikasi tidak crash.
