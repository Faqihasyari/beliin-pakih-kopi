"use client";

import { useReadContract } from "wagmi";
import { sepolia } from "wagmi/chains";
import { formatEther } from "viem";
import {
  CONTRACT_ABI,
  CONTRACT_ADDRESS,
  IS_CONTRACT_CONFIGURED,
} from "@/constants/contract";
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
      enabled: IS_CONTRACT_CONFIGURED,
      refetchInterval: 15_000,
    },
  });

  // Newest first: buat salinan baru sebelum dibalik agar tidak memutasi cache
  const daftar = memos
    ? [...memos].map((memo, index) => ({ ...memo, id: index })).reverse()
    : [];

  return (
    <section
      aria-labelledby="guestbook-heading"
      className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="guestbook-heading"
          className="text-xl font-bold text-amber-950"
        >
          Buku Tamu
        </h2>
        {IS_CONTRACT_CONFIGURED && !isLoading && !isError && memos && (
          <span className="font-mono text-xs font-medium tabular-nums text-stone-600">
            {memos.length} pesan on-chain
          </span>
        )}
      </div>

      {!IS_CONTRACT_CONFIGURED && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800"
        >
          Alamat contract belum diatur. Periksa file .env.local.
        </p>
      )}

      {IS_CONTRACT_CONFIGURED && isLoading && (
        <p className="animate-pulse text-sm text-stone-600">
          Memuat buku tamu...
        </p>
      )}

      {IS_CONTRACT_CONFIGURED && isError && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <span className="font-medium">Gagal memuat buku tamu.</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="min-h-[44px] cursor-pointer rounded-lg bg-red-700 px-4 py-2 font-semibold text-white transition hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {IS_CONTRACT_CONFIGURED &&
        !isLoading &&
        !isError &&
        daftar.length === 0 && (
          <p className="rounded-xl border border-dashed border-amber-200 bg-amber-50/50 p-5 text-center text-sm text-stone-700">
            Belum ada pesan. Jadilah yang pertama traktir Pakih kopi! ☕
          </p>
        )}

      {daftar.length > 0 && (
        <ul className="flex flex-col gap-3">
          {daftar.map((memo) => (
            <li
              key={`${memo.from}-${memo.timestamp}-${memo.id}`}
              className="rounded-xl border border-amber-200/80 bg-[#FAF7F2] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="font-semibold text-amber-950">
                    {memo.name}
                  </span>
                  <span className="font-mono text-xs text-stone-600">
                    ({shortenAddress(memo.from)})
                  </span>
                </div>
                <span className="rounded-md bg-amber-200/80 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-amber-950">
                  ☕ {formatEther(memo.amount)} ETH
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-stone-800">
                {memo.message}
              </p>
              <p className="mt-2.5 text-xs text-stone-600">
                {formatTimestamp(memo.timestamp)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
