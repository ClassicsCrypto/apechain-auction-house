import { http, createConfig } from "wagmi";
import { apeChain } from "wagmi/chains";
import { injected, walletConnect } from "wagmi/connectors";

// ApeChain configuration
export const apechain = {
  id: 33139,
  name: "ApeChain",
  network: "apechain",
  nativeCurrency: {
    decimals: 18,
    name: "ApeCoin",
    symbol: "APE",
  },
  rpcUrls: {
    public: { http: ["https://apechain.calderachain.xyz/http"] },
    default: { http: ["https://apechain.calderachain.xyz/http"] },
  },
  blockExplorers: {
    default: { name: "ApeScan", url: "https://apechain.caldera.xyz" },
  },
  testnet: false,
} as const;

export const config = createConfig({
  chains: [apechain] as any,
  connectors: [
    injected(),
    walletConnect({
      projectId: process.env.NEXT_PUBLIC_SEQUENCE_WALLET_CONNECT_ID || "",
    }),
  ],
  transports: {
    [apechain.id]: http(),
  },
});
