import { useNetwork } from "@/presentation/app-shell/workspace";

const pace = {
  simulation: "On mainnet this takes roughly 5 to 8 minutes. This simulation is sped up.",
  testnet: "Approve the payment in NoirWallet. Your test ZEC then turns into test USDT inside the link.",
};

export const FundingStep = () => (
  <p className="leading-relaxed text-mist">
    {pace[useNetwork()]} Keep this page open to get your link. If it closes, you can still take the
    money back in Recover.
  </p>
);
