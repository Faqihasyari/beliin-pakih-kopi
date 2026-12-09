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

/** Mempersingkat alamat wallet: 0x1234567890abcdef -> 0x1234...cdef */
export function shortenAddress(address: string): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/** Mengubah timestamp UNIX (detik, bigint) menjadi format tanggal & jam lokal Indonesia. */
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

/** Memvalidasi nominal ETH dari input teks. Mendukung koma maupun titik desimal. */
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

  try {
    const nilaiWei = parseEther(teks);
    if (nilaiWei <= 0n) {
      return { valid: false, pesan: "Nominal ETH harus lebih dari 0.", nilaiWei: null };
    }
    return { valid: true, pesan: null, nilaiWei };
  } catch {
    return {
      valid: false,
      pesan: "Nominal ETH tidak valid. Gunakan angka, contoh: 0.002",
      nilaiWei: null,
    };
  }
}

/** Mengubah error Wagmi/Viem menjadi pesan yang jelas dalam Bahasa Indonesia. */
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
    mentah.includes("rejected the request") ||
    mentah.includes("4001")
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
