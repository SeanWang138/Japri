import type { StaticImageData } from "next/image";
import anomapay from "@/presentation/partners/anomapay.svg";
import aws from "@/presentation/partners/aws.svg";
import bnbChain from "@/presentation/partners/bnb-chain.svg";
import flap from "@/presentation/partners/flap.svg";
import fourMeme from "@/presentation/partners/four-meme.svg";
import hinkal from "@/presentation/partners/hinkal.svg";
import nearIntents from "@/presentation/partners/near-intents.svg";
import noirWallet from "@/presentation/partners/noir-wallet.webp";
import nym from "@/presentation/partners/nym.svg";
import privacyPools from "@/presentation/partners/privacy-pools.svg";
import shieldedLabs from "@/presentation/partners/shielded-labs.svg";
import zama from "@/presentation/partners/zama.svg";
import zcash from "@/presentation/partners/zcash.svg";

type Partner = {
  name: string;
  logo: StaticImageData;
  height: number;
  tone: "ink" | "gray";
  wordmark: boolean;
};

export const partners: Partner[] = [
  { name: "Zcash", logo: zcash, height: 30, tone: "ink", wordmark: false },
  { name: "BNB Chain", logo: bnbChain, height: 28, tone: "ink", wordmark: false },
  { name: "Shielded Labs", logo: shieldedLabs, height: 32, tone: "gray", wordmark: true },
  { name: "Noir Wallet", logo: noirWallet, height: 30, tone: "gray", wordmark: false },
  { name: "NEAR Intents", logo: nearIntents, height: 27, tone: "ink", wordmark: true },
  { name: "Zama", logo: zama, height: 20, tone: "ink", wordmark: true },
  { name: "AWS", logo: aws, height: 30, tone: "ink", wordmark: true },
  { name: "Nym", logo: nym, height: 22, tone: "ink", wordmark: true },
  { name: "AnomaPay", logo: anomapay, height: 32, tone: "ink", wordmark: true },
  { name: "Hinkal", logo: hinkal, height: 28, tone: "ink", wordmark: true },
  { name: "Privacy Pools", logo: privacyPools, height: 30, tone: "ink", wordmark: false },
  { name: "Flap", logo: flap, height: 22, tone: "ink", wordmark: true },
  { name: "Four.meme", logo: fourMeme, height: 30, tone: "gray", wordmark: false },
];
