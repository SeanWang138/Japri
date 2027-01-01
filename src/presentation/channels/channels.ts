import type { StaticImageData } from "next/image";
import claude from "@/presentation/channels/claude.svg";
import cursor from "@/presentation/channels/cursor.svg";
import telegram from "@/presentation/channels/telegram.svg";
import whatsapp from "@/presentation/channels/whatsapp.svg";
import zcash from "@/presentation/channels/zcash.svg";
import noirWallet from "@/presentation/channels/noir-wallet.webp";

export type Channel = {
  name: string;
  logo: StaticImageData;
};

export const origin: Channel[] = [
  { name: "Zcash", logo: zcash },
  { name: "NoirWallet", logo: noirWallet },
];

export const channels: Channel[] = [
  { name: "WhatsApp", logo: whatsapp },
  { name: "Telegram", logo: telegram },
  { name: "Claude Code", logo: claude },
  { name: "Cursor", logo: cursor },
];
