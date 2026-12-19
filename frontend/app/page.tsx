import { Snowfall } from "@/components/landing/Snowfall";
import { SantaFlyby } from "@/components/landing/SantaFlyby";
import { TopNav } from "@/components/landing/TopNav";
import { WinterHero } from "@/components/landing/WinterHero";
import { WinterWelcomeSection } from "@/components/landing/WinterWelcomeSection";
import { CapabilitiesSection } from "@/components/landing/CapabilitiesSection";
import { WorkflowSection } from "@/components/landing/WorkflowSection";
import { ShowcaseSection } from "@/components/landing/ShowcaseSection";
import { WinterJourneySection } from "@/components/landing/WinterJourneySection";
import { FinalCtaSection } from "@/components/landing/FinalCtaSection";
import { FooterSection } from "@/components/landing/FooterSection";

export default function HomePage() {
  return (
    <div className="relative min-h-screen bg-[#07194D]">
      <a
        href="#problem"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-[#FFB84E] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#07194D]"
      >
        Skip to content
      </a>

      <Snowfall />
      <SantaFlyby />
      <TopNav />

      <main>
        <WinterHero />
        <WinterWelcomeSection />
        <CapabilitiesSection />
        <WorkflowSection />
        <ShowcaseSection />
        <WinterJourneySection />
        <FinalCtaSection />
      </main>

      <FooterSection />
    </div>
  );
}
