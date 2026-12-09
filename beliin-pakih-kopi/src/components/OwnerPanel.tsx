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
import {
  CONTRACT_ABI,
  CONTRACT_ADDRESS,
  IS_CONTRACT_CONFIGURED,
} from "@/constants/contract";
import { parseTxError } from "@/lib/utils";

export default function OwnerPanel() {
  const { address, isConnected, chainId } = useAccount();
  const queryClient = useQueryClient();

  const { data: ownerAddress } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "owner",
    chainId: sepolia.id,
    query: { enabled: IS_CONTRACT_CONFIGURED },
  });

  const { data: saldoContract, refetch: refetchSaldo } = useBalance({
    address: CONTRACT_ADDRESS,
    chainId: sepolia.id,
    query: {
      enabled: IS_CONTRACT_CONFIGURED,
      refetchInterval: 15_000,
    },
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
    reset();
  }, [address, chainId, reset]);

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

  const isSepolia = chainId === sepolia.id;
  const isOwner =
    IS_CONTRACT_CONFIGURED &&
    isConnected &&
    isSepolia &&
    !!address &&
    !!ownerAddress &&
    address.toLowerCase() === ownerAddress.toLowerCase();

  // Panel tidak dirender sama sekali untuk non-owner, belum connect, atau jaringan salah
  if (!isOwner) return null;

  const nilaiSaldo = saldoContract?.value ?? 0n;
  const isBusy = isPending || isConfirming;
  const tombolNonaktif = isBusy || nilaiSaldo === 0n;

  function handleWithdraw() {
    if (tombolNonaktif) return;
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
    <section
      aria-labelledby="owner-panel-heading"
      className="rounded-2xl border-2 border-dashed border-amber-500 bg-amber-100/80 p-5 sm:p-6"
    >
      <h2
        id="owner-panel-heading"
        className="text-xl font-bold text-amber-950"
      >
        Panel Pemilik
      </h2>
      <p className="mt-1 text-sm text-stone-700">
        Total saldo di dalam contract:
      </p>
      <p className="my-2 font-mono text-3xl font-bold tabular-nums text-amber-950">
        {formatEther(nilaiSaldo)} ETH
      </p>

      {nilaiSaldo === 0n && (
        <p className="mb-3 text-sm font-medium text-stone-700">
          Belum ada saldo untuk ditarik.
        </p>
      )}

      <button
        type="button"
        onClick={handleWithdraw}
        disabled={tombolNonaktif}
        className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-amber-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-700"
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
          className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center text-sm font-medium text-amber-950 underline underline-offset-2"
        >
          Lihat transaksi di Sepolia Etherscan
        </a>
      )}
    </section>
  );
}
