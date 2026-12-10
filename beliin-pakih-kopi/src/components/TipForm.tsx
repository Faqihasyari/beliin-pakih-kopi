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
      className="rounded-none border-[3px] border-black bg-white p-5 shadow-[8px_8px_0px_0px_#000000] sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-3">
        <h2
          id="tip-form-heading"
          className="text-xl font-bold uppercase tracking-tight text-black"
        >
          Kirim Kopi untuk Pakih
        </h2>
        <span className="border-2 border-black bg-[#FFDE00] px-2 py-0.5 font-mono text-xs font-bold uppercase text-black">
          ETH TIP
        </span>
      </div>

      {!IS_CONTRACT_CONFIGURED && (
        <p
          role="alert"
          className="mb-4 rounded-none border-2 border-black bg-[#FF5A5F] p-3.5 text-sm font-bold text-black shadow-[4px_4px_0px_0px_#000000]"
        >
          Alamat contract belum diatur. Periksa file .env.local.
        </p>
      )}

      {isWrongNetwork && (
        <div
          role="alert"
          className="mb-5 flex flex-col gap-3 rounded-none border-2 border-black bg-[#FFDE00] p-4 text-sm text-black shadow-[4px_4px_0px_0px_#000000] sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="font-bold">
            Jaringan salah. Silakan ganti ke Sepolia Testnet.
          </span>
          <button
            type="button"
            onClick={() => switchChain({ chainId: sepolia.id })}
            disabled={isSwitching}
            className="min-h-[44px] shrink-0 cursor-pointer rounded-none border-2 border-black bg-white px-4 py-2 font-bold text-black shadow-[4px_4px_0px_0px_#000000] transition hover:bg-[#7DD3FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-700 disabled:active:translate-x-0 disabled:active:translate-y-0"
          >
            {isSwitching ? "Mengganti..." : "Ganti ke Sepolia"}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <fieldset
          disabled={isBusy || isWrongNetwork}
          className="flex flex-col gap-5 disabled:opacity-75"
        >
          {/* Nama */}
          <div>
            <label
              htmlFor="nama"
              className="mb-1.5 block text-sm font-bold uppercase tracking-wide text-black"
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
              className="min-h-[44px] w-full rounded-none border-2 border-black bg-white px-3.5 py-2.5 text-sm font-medium text-black shadow-[4px_4px_0px_0px_#000000] placeholder:text-neutral-600 focus-visible:bg-[#FFFDF5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
            />
            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#B91C1C]">
                {touched.name ? namaError : ""}
              </span>
              <span className="font-mono font-bold tabular-nums text-black">
                {name.length}/{BATAS_NAMA}
              </span>
            </div>
          </div>

          {/* Pesan */}
          <div>
            <label
              htmlFor="pesan"
              className="mb-1.5 block text-sm font-bold uppercase tracking-wide text-black"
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
              className="w-full rounded-none border-2 border-black bg-white px-3.5 py-2.5 text-sm font-medium text-black shadow-[4px_4px_0px_0px_#000000] placeholder:text-neutral-600 focus-visible:bg-[#FFFDF5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
            />
            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#B91C1C]">
                {touched.message ? pesanKosongError : ""}
              </span>
              <span className="font-mono font-bold tabular-nums text-black">
                {message.length}/{BATAS_PESAN}
              </span>
            </div>
          </div>

          {/* Pilihan cepat */}
          <div>
            <span className="mb-2 block text-sm font-bold uppercase tracking-wide text-black">
              Pilih Jumlah Kopi
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {PILIHAN_KOPI.map((opsi) => {
                const aktif = pilihanCepat === opsi.nilai;
                return (
                  <button
                    key={opsi.nilai}
                    type="button"
                    aria-pressed={aktif}
                    onClick={() => pilihKopi(opsi.nilai)}
                    className={`min-h-[52px] cursor-pointer rounded-none border-2 border-black px-3 py-2.5 text-sm font-bold text-black shadow-[4px_4px_0px_0px_#000000] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none ${
                      aktif
                        ? "bg-[#FFDE00]"
                        : "bg-white hover:bg-[#FFDE00]/60"
                    }`}
                  >
                    <div>☕ {opsi.label}</div>
                    <div className="mt-0.5 font-mono text-xs font-bold tabular-nums text-black">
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
              className="mb-1.5 block text-sm font-bold uppercase tracking-wide text-black"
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
              className="min-h-[44px] w-full rounded-none border-2 border-black bg-white px-3.5 py-2.5 font-mono text-sm font-bold text-black tabular-nums shadow-[4px_4px_0px_0px_#000000] placeholder:font-normal placeholder:text-neutral-600 focus-visible:bg-[#FFFDF5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
            />
            {touched.amount && hasilNominal.pesan && (
              <p className="mt-2 text-xs font-bold text-[#B91C1C]">
                {hasilNominal.pesan}
              </p>
            )}
            {saldoTidakCukup && (
              <p
                role="alert"
                className="mt-2 border-2 border-black bg-[#FF5A5F] p-2.5 text-xs font-bold text-black shadow-[4px_4px_0px_0px_#000000]"
              >
                {PESAN_SALDO_KURANG}
              </p>
            )}
          </div>
        </fieldset>

        <p className="border-l-4 border-black bg-[#FFFDF5] px-3 py-1.5 text-xs font-semibold text-neutral-900">
          Pesanmu akan tersimpan permanen di blockchain.
        </p>

        {pesanError && (
          <p
            role="alert"
            className="rounded-none border-2 border-black bg-[#FF5A5F] p-3.5 text-sm font-bold text-black shadow-[4px_4px_0px_0px_#000000]"
          >
            {pesanError}
          </p>
        )}

        <button
          type="submit"
          disabled={tombolNonaktif}
          className="flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-none border-2 border-black bg-[#FF6B00] px-4 py-3.5 text-sm font-bold uppercase tracking-wide text-black shadow-[4px_4px_0px_0px_#000000] transition hover:bg-[#FFDE00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-700 disabled:hover:bg-neutral-200 disabled:active:translate-x-0 disabled:active:translate-y-0 disabled:active:shadow-[4px_4px_0px_0px_#000000]"
        >
          {isBusy && (
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent"
            />
          )}
          {teksTombol()}
        </button>

        {hash && isConfirming && (
          <a
            href={`https://sepolia.etherscan.io/tx/${hash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center border-2 border-black bg-[#7DD3FC] px-4 py-2 text-center font-mono text-xs font-bold uppercase text-black shadow-[4px_4px_0px_0px_#000000] transition hover:bg-[#FFDE00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"
          >
            Lihat transaksi di Sepolia Etherscan
          </a>
        )}
      </form>
    </section>
  );
}
