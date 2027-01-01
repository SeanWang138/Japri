import { Closing } from "@/presentation/landing/closing";
import { McpSetup } from "@/presentation/landing/mcp-setup";
import { PartnerMarquee } from "@/presentation/landing/partner-marquee";
import { Privacy } from "@/presentation/landing/privacy";
import { Simulation } from "@/presentation/landing/simulation";
import { SiteHeader } from "@/presentation/landing/site-header";
import { Story } from "@/presentation/landing/story";
import { LandingMotion } from "@/presentation/motion/landing-motion";

export default function Home() {
  return (
    <LandingMotion>
      <SiteHeader />
      <main>
        <Story />
        <div data-motion="sheet" className="sheet">
          <PartnerMarquee />
          <Simulation />
          <McpSetup />
          <Privacy />
        </div>
      </main>
      <Closing />
    </LandingMotion>
  );
}
