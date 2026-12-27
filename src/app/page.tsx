import { HeroSlider } from '@/components/home/HeroSlider';
import { ReadyMadeShowcase } from '@/components/home/ReadyMadeShowcase';
import { CraftStepsSection } from '@/components/home/CraftStepsSection';

export default function HomePage() {
  return (
    <div className="w-full">
      <HeroSlider />
      <ReadyMadeShowcase />
      <CraftStepsSection />
    </div>
  );
}
