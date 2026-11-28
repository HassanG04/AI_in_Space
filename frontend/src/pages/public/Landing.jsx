import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import DestinationCard from '../../components/common/DestinationCard.jsx';
import HeroSection from '../../components/common/HeroSection.jsx';
import { Button, Card, SectionHeading } from '../../components/common/primitives.jsx';
import { roles } from '../../context/auth.js';
import { destinations } from '../../destinations.js';

export default function Landing() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash === '#destinations') {
      const heading = document.getElementById('destinations-title');
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView();
    }
  }, [hash, key]);

  return (
    <>
      <HeroSection landing eyebrow="NASA Visual Intelligence Platform"
        title={<>Beyond observation.<br /><span>Into discovery.</span></>}
        description="Explore how astronomical observations, satellite imagery, and AI can help answer questions about Earth and the worlds beyond it.">
        <Button to="/#destinations">Explore destinations</Button>
        <Button to="/methodology" variant="secondary">Behind the Science</Button>
      </HeroSection>
      <section id="destinations" className="frame section" aria-labelledby="destinations-title">
        <SectionHeading id="destinations-title" title="Scientific destinations" tabIndex={-1} />
        <div className="destination-grid">
          {destinations.map((destination) => <DestinationCard key={destination.key} destination={destination} />)}
        </div>
      </section>
      <section className="frame section account-section" aria-labelledby="accounts-title">
        <SectionHeading id="accounts-title" title="Choose how to explore"
          description="NVIP is preparing two account types for different ways of working with scientific data." />
        <div className="two-column">
          {Object.entries(roles).map(([key, role]) => (
            <Card key={key}>
              <h3>{role.label}</h3>
              <p>{role.description}</p>
              <Button to={`/register?role=${key}`} variant="secondary">View {role.label} account</Button>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
