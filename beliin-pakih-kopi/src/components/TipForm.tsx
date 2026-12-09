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
import toast from "react-hot-toast";
import {
  CONTRACT_ABI,
  CONTRACT_ADDRESS,
  IS_CONTRACT_CONFIGURED,
} from "@/constants/contract";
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
  const [touched, setTouched] = useState({
    name: false,
    message: false,
    amount: false,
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

  const { data: saldoWallet } = useBalance({
    address,
    chainId: sepolia.id,
    query: { enabled: isConnected && Boolean(address) },
  });

  const hashDitangani = useRef<string | null>(null);

  const isWrongNetwork = isConnected && chainId !== sepolia.id;
  const isBusy = isPending || isConfirming;
  const activeError = writeError ?? receiptError;
  const pesanError = activeError ? parseTxError(activeError) : null;

  // Reset state transaksi jika wallet diganti, diputus, atau jaringan berubah
  useEffect(() => {
    reset();
  }, [address, chainId, reset]);

  // Validasi input
  const namaError = name.trim() === "" ? "Nama tidak boleh kosong." : null;
  const pesanKosongError =
    message.trim() === "" ? "Pesan tidak boleh kosong." : null;
  const hasilNominal = validateAmount(amount);

  // Cek apakah saldo cukup untuk membayar tip + sisa gas fee
  const saldoTidakCukup =
    isConnected &&
    !isWrongNetwork &&
    hasilNominal.valid &&
    hasilNominal.nilaiWei !== null &&
    saldoWallet !== undefined &&
    hasilNominal.nilaiWei >= saldoWallet.value;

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
      queryClient.invalidateQueries();
      reset();
    }
  }, [isSuccess, hash, queryClient, reset]);

  // Error saat mengirim transaksi atau menunggu receipt
  useEffect(() => {
    if (activeError) {
      toast.error(parseTxError(activeError));
    }
  }, [activeError]);

  function bersihkanErrorTransaksi() {
    if (writeError || receiptError) reset();
  }

  function pilihKopi(nilai: string) {
    bersihkanErrorTransaksi();
    setPilihanCepat(nilai);
    setAmount(nilai);
    setTouched((t) => ({ ...t, amount: true }));
  }

  function ubahNominal(nilai: string) {
    bersihkanErrorTransaksi();
    setPilihanCepat(null);
    setAmount(nilai);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTouched({ name: true, message: true, amount: true });

    if (!formValid || hasilNominal.nilaiWei === null || isBusy) return;
    if (!isConnected || isWrongNetwork || !IS_CONTRACT_CONFIGURED) return;

    reset();
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "beliKopi",
      args: [name.trim(), message.trim()],
      value: hasilNominal.nilaiWei,
      chainId: sepolia.id,
    });
  }

  function teksTombol(): string {
    if (!isConnected) return "Hubungkan Wallet Terlebih Dahulu";
    if (isWrongNetwork) return "Jaringan Salah - Ganti ke Sepolia";
    if (isPending) return "Menunggu konfirmasi wallet...";
    if (isConfirming) return "Menunggu konfirmasi jaringan (Pending)...";
    return "Kirim Kopi";
  }

  const tombolNonaktif =
    !isConnected ||
    isWrongNetwork ||
    isBusy ||
    !formValid ||
    !IS_CONTRACT_CONFIGURED;

  return (
    <section
      aria-labelledby="tip-form-heading"
      className="rounded-2xl border border-amber-200 border-t-4 border-t-amber-700 bg-white p-5 shadow-sm sm:p-6"
    >
      <h2
        id="tip-form-heading"
        className="mb-4 text-xl font-bold text-amber-950"
      >
        Kirim Kopi untuk Pakih
      </h2>

      {!IS_CONTRACT_CONFIGURED && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800"
        >
          Alamat contract belum diatur. Periksa file .env.local.
        </p>
      )}

      {isWrongNetwork && (
        <div
          role="alert"
          className="mb-4 flex flex-col gap-3 rounded-xl border border-orange-200 bg-orange-50 p-3.5 text-sm text-orange-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="font-medium">
            Jaringan salah. Silakan ganti ke Sepolia Testnet.
          </span>
          <button
            type="button"
            onClick={() => switchChain({ chainId: sepolia.id })}
            disabled={isSwitching}
            className="min-h-[44px] shrink-0 cursor-pointer rounded-lg bg-orange-700 px-4 py-2 font-semibold text-white transition hover:bg-orange-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSwitching ? "Mengganti..." : "Ganti ke Sepolia"}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <fieldset
          disabled={isBusy || isWrongNetwork}
          className="flex flex-col gap-4 disabled:opacity-70"
        >
          {/* Nama */}
          <div>
            <label
              htmlFor="nama"
              className="mb-1.5 block text-sm font-semibold text-stone-800"
            >
              Nama
            </label>
            <input
              id="nama"
              type="text"
              value={name}
              maxLength={BATAS_NAMA}
              onChange={(e) => {
                bersihkanErrorTransaksi();
                setName(e.target.value);
              }}
              onBlur={() => setTouched((t) => ({ ...t, name: true }))}
              placeholder="Nama kamu"
              className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-500 focus-visible:border-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700/30"
            />
            <div className="mt-1 flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-red-700">
                {touched.name ? namaError : ""}
              </span>
              <span className="font-mono tabular-nums text-stone-600">
                {name.length}/{BATAS_NAMA}
              </span>
            </div>
          </div>

          {/* Pesan */}
          <div>
            <label
              htmlFor="pesan"
              className="mb-1.5 block text-sm font-semibold text-stone-800"
            >
              Pesan Dukungan
            </label>
            <textarea
              id="pesan"
              rows={3}
              value={message}
              maxLength={BATAS_PESAN}
              onChange={(e) => {
                bersihkanErrorTransaksi();
                setMessage(e.target.value);
              }}
              onBlur={() => setTouched((t) => ({ ...t, message: true }))}
              placeholder="Tulis pesan dukunganmu..."
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-500 focus-visible:border-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700/30"
            />
            <div className="mt-1 flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-red-700">
                {touched.message ? pesanKosongError : ""}
              </span>
              <span className="font-mono tabular-nums text-stone-600">
                {message.length}/{BATAS_PESAN}
              </span>
            </div>
          </div>

          {/* Pilihan cepat */}
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-stone-800">
              Pilih Jumlah Kopi
            </span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {PILIHAN_KOPI.map((opsi) => {
                const aktif = pilihanCepat === opsi.nilai;
                return (
                  <button
                    key={opsi.nilai}
                    type="button"
                    aria-pressed={aktif}
                    onClick={() => pilihKopi(opsi.nilai)}
                    className={`min-h-[48px] cursor-pointer rounded-xl border px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:ring-offset-2 ${
                      aktif
                        ? "border-amber-800 bg-amber-700 text-white shadow-sm"
                        : "border-amber-300 bg-amber-50/70 text-amber-950 hover:bg-amber-100"
                    }`}
                  >
                    <div>☕ {opsi.label}</div>
                    <div
                      className={`mt-0.5 font-mono text-xs tabular-nums ${
                        aktif ? "text-amber-50" : "text-stone-700"
                      }`}
                    >
                      {opsi.nilai} ETH
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Nominal custom */}
          <div>
            <label
              htmlFor="nominal"
              className="mb-1.5 block text-sm font-semibold text-stone-800"
            >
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
              className="min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 tabular-nums placeholder:text-stone-500 focus-visible:border-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700/30"
            />
            {touched.amount && hasilNominal.pesan && (
              <p className="mt-1 text-xs font-medium text-red-700">
                {hasilNominal.pesan}
              </p>
            )}
            {saldoTidakCukup && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                {PESAN_SALDO_KURANG}
              </p>
            )}
          </div>
        </fieldset>

        <p className="text-xs text-stone-600">
          Pesanmu akan tersimpan permanen di blockchain.
        </p>

        {pesanError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800"
          >
            {pesanError}
          </p>
        )}

        <button
          type="submit"
          disabled={tombolNonaktif}
          className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-600"
        >
          {isBusy && (
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
            />
          )}
          {teksTombol()}
        </button>

        {hash && isConfirming && (
          <a
            href={`https://sepolia.etherscan.io/tx/${hash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center text-center text-sm font-medium text-amber-800 underline underline-offset-2 hover:text-amber-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700 focus-visible:ring-offset-2"
          >
            Lihat transaksi di Sepolia Etherscan
          </a>
        )}
      </form>
    </section>
  );
}
