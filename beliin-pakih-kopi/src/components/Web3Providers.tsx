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

const coffeeTheme = lightTheme({
  accentColor: "#B45309",
  accentColorForeground: "#FFFFFF",
  borderRadius: "medium",
});

export default function Web3Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          locale="id-ID"
          initialChain={sepolia}
          theme={coffeeTheme}
        >
          {children}
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: "#1F1612",
                color: "#FAF7F2",
                borderRadius: "10px",
              },
            }}
          />
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
