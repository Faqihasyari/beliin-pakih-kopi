"use client";

import "@rainbow-me/rainbowkit/styles.css";

import { ReactNode, useState } from "react";
import { WagmiProvider, http } from "wagmi";
import { sepolia } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RainbowKitProvider,
  getDefaultConfig,
  lightTheme,
} from "@rainbow-me/rainbowkit";
import { Toaster } from "react-hot-toast";

const projectId =
  process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID?.trim() || "demo-project-id";
const rpcUrl = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL?.trim();

const config = getDefaultConfig({
  appName: "Beliin Pakih Kopi",
  projectId,
  chains: [sepolia],
  transports: {
    [sepolia.id]: rpcUrl ? http(rpcUrl) : http(),
  },
  ssr: true,
});

const brutalTheme = lightTheme({
  accentColor: "#FFDE00",
  accentColorForeground: "#000000",
  borderRadius: "none",
});

export default function Web3Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          locale="id-ID"
          initialChain={sepolia}
          theme={brutalTheme}
        >
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: "#FFDE00",
                color: "#000000",
                border: "2px solid #000000",
                borderRadius: "0px",
                boxShadow: "4px 4px 0px 0px #000000",
                fontWeight: 700,
              },
              success: {
                style: {
                  background: "#B8FF9F",
                  color: "#000000",
                },
              },
              error: {
                style: {
                  background: "#FF5A5F",
                  color: "#000000",
                },
              },
            }}
          />
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
