import agent from "../../../.github/readme/agent.gif";
import claim from "../../../.github/readme/claim.gif";
import cover from "../../../.github/readme/cover.webp";
import privacy from "../../../.github/readme/privacy.gif";
import send from "../../../.github/readme/send.gif";
import takeBack from "../../../.github/readme/take-back.gif";
import videoDemo from "../../../.github/readme/video-demo.webp";
import videoPitch from "../../../.github/readme/video-pitch.webp";
import backup from "@/presentation/docs/media/backup.webp";
import pocket from "@/presentation/docs/media/pocket.webp";
import ready from "@/presentation/docs/media/ready.webp";
import recover from "@/presentation/docs/media/recover.webp";
import wallet from "@/presentation/docs/media/wallet.webp";

export const media = {
  agent,
  backup,
  claim,
  cover,
  pocket,
  privacy,
  ready,
  recover,
  send,
  takeBack,
  videoDemo,
  videoPitch,
  wallet,
};

export type MediaName = keyof typeof media;
