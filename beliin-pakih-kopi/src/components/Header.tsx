"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function Header() {
  return (
    <header className="flex flex-col items-center gap-4 border-b border-amber-200/80 pb-6 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
      <div className="min-w-0">
        <div className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-xl ring-1 ring-amber-300/70"
          >
            ☕
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-amber-950 sm:text-3xl">
            Beliin Pakih Kopi
          </h1>
        </div>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-stone-700">
          Traktir Pakih secangkir kopi dan tinggalkan pesan abadi di blockchain
          Sepolia ☕
        </p>
      </div>
      <div className="shrink-0">
        <ConnectButton
          label="Connect Wallet"
          accountStatus="address"
          chainStatus="icon"
          showBalance={false}
        />
      </div>
    </header>
  );
}
