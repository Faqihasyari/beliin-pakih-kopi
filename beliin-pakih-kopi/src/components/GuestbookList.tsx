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
      className="rounded-none border-[3px] border-black bg-white p-5 shadow-[8px_8px_0px_0px_#000000] sm:p-6"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-3">
        <h2
          id="guestbook-heading"
          className="text-xl font-bold uppercase tracking-tight text-black"
        >
          Buku Tamu
        </h2>
        {IS_CONTRACT_CONFIGURED && !isLoading && !isError && memos && (
          <span className="border-2 border-black bg-[#7DD3FC] px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums text-black">
            {memos.length} pesan on-chain
          </span>
        )}
      </div>

      {!IS_CONTRACT_CONFIGURED && (
        <p
          role="alert"
          className="rounded-none border-2 border-black bg-[#FF5A5F] p-3.5 text-sm font-bold text-black shadow-[4px_4px_0px_0px_#000000]"
        >
          Alamat contract belum diatur. Periksa file .env.local.
        </p>
      )}

      {IS_CONTRACT_CONFIGURED && isLoading && (
        <p className="animate-pulse border-2 border-black bg-[#FFDE00]/50 p-4 font-mono text-sm font-bold text-black">
          Memuat buku tamu...
        </p>
      )}

      {IS_CONTRACT_CONFIGURED && isError && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-none border-2 border-black bg-[#FF5A5F] p-4 text-sm text-black shadow-[4px_4px_0px_0px_#000000]"
        >
          <span className="font-bold">Gagal memuat buku tamu.</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="min-h-[44px] cursor-pointer rounded-none border-2 border-black bg-white px-4 py-2 font-bold text-black shadow-[4px_4px_0px_0px_#000000] transition hover:bg-[#FFDE00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {IS_CONTRACT_CONFIGURED &&
        !isLoading &&
        !isError &&
        daftar.length === 0 && (
          <p className="rounded-none border-2 border-dashed border-black bg-[#FFFDF5] p-5 text-center text-sm font-bold text-black">
            Belum ada pesan. Jadilah yang pertama traktir Pakih kopi! ☕
          </p>
        )}

      {daftar.length > 0 && (
        <ul className="flex flex-col gap-4">
          {daftar.map((memo) => (
            <li
              key={`${memo.from}-${memo.timestamp}-${memo.id}`}
              className="rounded-none border-2 border-black bg-[#FFFDF5] p-4 shadow-[5px_5px_0px_0px_#000000]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-base font-bold text-black">
                    {memo.name}
                  </span>
                  <span className="font-mono text-xs font-bold text-neutral-700">
                    ({shortenAddress(memo.from)})
                  </span>
                </div>
                <span className="rounded-none border-2 border-black bg-[#FFDE00] px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-black">
                  ☕ {formatEther(memo.amount)} ETH
                </span>
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm font-medium leading-relaxed text-black">
                {memo.message}
              </p>
              <p className="mt-3 border-t border-black/20 pt-2 font-mono text-xs font-semibold text-neutral-700">
                {formatTimestamp(memo.timestamp)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
