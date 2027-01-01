import Image from "next/image";
import usdt from "@/presentation/ui/coins/usdt.svg";
import zec from "@/presentation/ui/coins/zec.svg";

const logos = { ZEC: zec, USDT: usdt };

export const Coin = ({ symbol }: { symbol: keyof typeof logos }) => (
  <span className="whitespace-nowrap">
    <Image
      src={logos[symbol]}
      alt=""
      className="mr-[0.3em] inline-block size-[1.15em] align-[-0.2em]"
    />
    {symbol}
  </span>
);
