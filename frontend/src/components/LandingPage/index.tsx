import AISpotlight from "./AISpotlight";
import FeaturesSection from "./FeaturesSection";
import FinalCTA from "./FinalCTA";
import HowItWorks from "./HowItWorks";
import LandingFooter from "./LandingFooter";
import LandingHeader from "./LandingHeader";
import HeroSection from "./HeroSection";

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-void text-frost">
      <LandingHeader />

      <HeroSection />

      <FeaturesSection />

      <HowItWorks />

      <AISpotlight />

      <FinalCTA />

      <LandingFooter />
    </main>
  );
}