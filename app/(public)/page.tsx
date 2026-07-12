import Hero from "@/components/marketing/Hero";
import TrustStrip from "@/components/marketing/TrustStrip";
import HowItWorks from "@/components/marketing/HowItWorks";
import ServiceCards from "@/components/marketing/ServiceCards";
import ForFamilies from "@/components/marketing/ForFamilies";
import ConnectorSection from "@/components/marketing/ConnectorSection";
import PricingTeaser from "@/components/marketing/PricingTeaser";
import AboutSection from "@/components/marketing/AboutSection";
import ContactSection from "@/components/marketing/ContactSection";

export default function Home() {
  return (
    <>
      <Hero />
      <TrustStrip />
      <HowItWorks />
      <ServiceCards />
      <ForFamilies />
      <ConnectorSection />
      <PricingTeaser />
      <AboutSection />
      <ContactSection />
    </>
  );
}
