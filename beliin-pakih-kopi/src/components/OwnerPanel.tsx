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
      className="rounded-none border-[3px] border-black bg-[#B8FF9F] p-5 shadow-[8px_8px_0px_0px_#000000] sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-3">
        <span className="border-2 border-black bg-black px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-[#B8FF9F]">
          PANEL PEMILIK
        </span>
        <span className="font-mono text-xs font-bold uppercase text-black">
          OWNER VERIFIED
        </span>
      </div>

      <h2
        id="owner-panel-heading"
        className="text-xl font-bold uppercase tracking-tight text-black"
      >
        Panel Pemilik
      </h2>
      <p className="mt-1 text-sm font-semibold text-black">
        Total saldo di dalam contract:
      </p>
      <p className="my-3 inline-block border-2 border-black bg-white px-3.5 py-2 font-mono text-2xl font-bold tabular-nums text-black shadow-[4px_4px_0px_0px_#000000] sm:text-3xl">
        {formatEther(nilaiSaldo)} ETH
      </p>

      {nilaiSaldo === 0n && (
        <p className="mb-3 text-sm font-bold text-black">
          Belum ada saldo untuk ditarik.
        </p>
      )}

      <button
        type="button"
        onClick={handleWithdraw}
        disabled={tombolNonaktif}
        className="flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-none border-2 border-black bg-[#FFDE00] px-4 py-3.5 text-sm font-bold uppercase tracking-wide text-black shadow-[4px_4px_0px_0px_#000000] transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-700 disabled:hover:bg-neutral-200 disabled:active:translate-x-0 disabled:active:translate-y-0 disabled:active:shadow-[4px_4px_0px_0px_#000000]"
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
          className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center border-2 border-black bg-white px-4 py-2 font-mono text-xs font-bold uppercase text-black shadow-[4px_4px_0px_0px_#000000] transition hover:bg-[#FFDE00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"
        >
          Lihat transaksi di Sepolia Etherscan
        </a>
      )}
    </section>
  );
}
