"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function Header() {
  return (
    <header className="flex flex-col gap-5 border-b-[3px] border-black pb-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="mb-3 inline-block border-2 border-black bg-[#7DD3FC] px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-black shadow-[3px_3px_0px_0px_#000000]">
          SEPOLIA TESTNET
        </div>
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-black bg-[#FFDE00] text-xl shadow-[4px_4px_0px_0px_#000000]"
          >
            ☕
          </span>
          <h1 className="text-3xl font-bold uppercase tracking-tight text-black sm:text-4xl">
            BELIIN PAKIH KOPI
          </h1>
        </div>
        <p className="mt-3 max-w-md text-sm font-medium leading-relaxed text-neutral-900">
          Traktir Pakih secangkir kopi dan tinggalkan pesan abadi di blockchain
          Sepolia ☕
        </p>
      </div>

      <div className="shrink-0 sm:pt-1">
        <ConnectButton.Custom>
          {({
            account,
            chain,
            openAccountModal,
            openChainModal,
            openConnectModal,
            mounted,
          }) => {
            const ready = mounted;
            const connected = ready && account && chain;

            return (
              <div
                {...(!ready && {
                  "aria-hidden": true,
                  className: "pointer-events-none select-none opacity-0",
                })}
              >
                {(() => {
                  if (!connected) {
                    return (
                      <button
                        type="button"
                        onClick={openConnectModal}
                        className="min-h-[44px] w-full cursor-pointer rounded-none border-2 border-black bg-[#FFDE00] px-5 py-2.5 text-sm font-bold uppercase tracking-wide text-black shadow-[4px_4px_0px_0px_#000000] transition hover:bg-[#FF6B00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none sm:w-auto"
                      >
                        Connect Wallet
                      </button>
                    );
                  }

                  if (chain.unsupported) {
                    return (
                      <button
                        type="button"
                        onClick={openChainModal}
                        className="min-h-[44px] w-full cursor-pointer rounded-none border-2 border-black bg-[#FF5A5F] px-4 py-2.5 text-sm font-bold uppercase tracking-wide text-black shadow-[4px_4px_0px_0px_#000000] transition hover:bg-[#FFDE00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none sm:w-auto"
                      >
                        Ganti Jaringan
                      </button>
                    );
                  }

                  return (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={openChainModal}
                        className="min-h-[44px] cursor-pointer rounded-none border-2 border-black bg-[#7DD3FC] px-3 py-2 font-mono text-xs font-bold uppercase text-black shadow-[4px_4px_0px_0px_#000000] transition hover:bg-[#FFDE00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"
                      >
                        {chain.name ?? "Sepolia"}
                      </button>
                      <button
                        type="button"
                        onClick={openAccountModal}
                        className="min-h-[44px] cursor-pointer rounded-none border-2 border-black bg-white px-4 py-2 font-mono text-xs font-bold text-black shadow-[4px_4px_0px_0px_#000000] transition hover:bg-[#FFDE00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 active:translate-x-[4px] active:translate-y-[4px] active:shadow-none"
                      >
                        {account.displayName}
                      </button>
                    </div>
                  );
                })()}
              </div>
            );
          }}
        </ConnectButton.Custom>
      </div>
    </header>
  );
}
