import type { StaticImageData } from "next/image";
import bnbChain from "@/presentation/partners/bnb-chain.svg";
import nearIntents from "@/presentation/partners/near-intents.svg";
import noirWallet from "@/presentation/partners/noir-wallet.webp";
import shieldedLabs from "@/presentation/partners/shielded-labs.svg";
import zcash from "@/presentation/partners/zcash.svg";

type Partner = {
  name: string;
  logo: StaticImageData;
  height: number;
  tone: "ink" | "gray";
  wordmark: boolean;
};

export const partners: Partner[] = [
  { name: "Shielded Labs", logo: shieldedLabs, height: 36, tone: "gray", wordmark: true },
  { name: "NoirWallet", logo: noirWallet, height: 32, tone: "gray", wordmark: false },
  { name: "Zcash", logo: zcash, height: 32, tone: "ink", wordmark: false },
  { name: "BNB Chain", logo: bnbChain, height: 30, tone: "ink", wordmark: false },
  { name: "NEAR Intents", logo: nearIntents, height: 28, tone: "ink", wordmark: true },
];
