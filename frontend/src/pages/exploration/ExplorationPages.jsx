import HeroSection from '../../components/common/HeroSection.jsx';
import { Card, SectionHeading } from '../../components/common/primitives.jsx';
import { methodology } from '../../destinations.js';

export function Methodology() {
  return (
    <div className="frame discovery" data-destination={methodology.key}>
      <HeroSection title={methodology.name} description={methodology.description} />
      <section className="section" aria-labelledby="methods-title">
        <SectionHeading id="methods-title" title="Data and methods" />
        <Card><p>Dataset provenance, processing methods, and model limitations will be documented here as workspaces are integrated.</p></Card>
      </section>
    </div>
  );
}
