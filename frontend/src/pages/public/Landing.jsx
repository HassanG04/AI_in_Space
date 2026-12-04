import { scrollSection } from '../../hooks/scrollSection.js';
import { magneticCard } from '../../components/common/magneticCard.js';
import { RoleDetails } from '../../components/common/RoleDetails.jsx';
import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, Asterisk, ScanLine, Waves, Sparkles, Telescope } from 'lucide-react';
import HeroSection from '../../components/common/HeroSection.jsx';
import { Button, SectionHeading } from '../../components/common/primitives.jsx';
import { roles } from '../../context/auth.js';
import AmbientSky from '../../features/ambient/AmbientSky.jsx';
import { useSectionReveal } from '../../hooks/useSectionReveal.js';
import { destinations } from '../../destinations.js';
import { useDarkTheme } from '../../features/accessibility/useDarkTheme.js';
import { imagery } from './imagery.js';
import './landing.css';

const destinationCopy = {
  exoplanets: 'Investigate distant planetary systems, follow transit signals, and explore how AI can help identify candidates.',
  earth: 'Compare satellite observations to investigate how landscapes and water systems change over time.',
  research: 'Frame scientific questions, trace the literature, and explore AI-assisted investigation.',
  analytics: 'Look for patterns across observations and explore what population-level analysis can reveal.',
};

const progression = [
  { name: 'Observation', detail: 'Telescope and satellite observations', Icon: ScanLine },
  { name: 'Intelligence', detail: 'Data processing, analytics, and AI', Icon: Waves },
  { name: 'Discovery', detail: 'Evidence you can explore and question', Icon: Sparkles },
];

const accountPaths = [
  {
    role: 'explorer', accent: 'exoplanets', image: imagery.exoplanets, identity: 'Driven by curiosity.',
    features: ['Educational exploration', 'Interactive scientific tools', 'Accessible explanations', 'Limited literature retrieval'],
    action: 'Begin exploring', Icon: Asterisk,
  },
  {
    role: 'researcher', accent: 'research', image: imagery.research, identity: 'Driven by discovery.',
    features: ['Detailed investigations', 'Advanced analysis', 'Broader supported literature access', 'Technical insights'],
    action: 'Begin investigating', Icon: Telescope,
  },
];

function ImageCredit({ image }) {
  return <a className="image-credit" href={image.source}>{image.credit}</a>;
}

function DestinationPortal({ destination }) {
  const image = imagery[destination.key];
  return (
    <article className="landing-portal" data-destination={destination.key}>
      <div className="landing-portal-link">
        <div className="landing-portal-media">
          <img src={image.src} alt={image.alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
        </div>
        <div className="landing-portal-copy">
          <p className="landing-label">{image.kind}</p>
          <h3><Link className="card-target" to={destination.path} aria-describedby={`portal-${destination.key}-description`}>
            {destination.name}
          </Link></h3>
          <p id={`portal-${destination.key}-description`}>{destinationCopy[destination.key]}</p>
        </div>
        <span className="landing-portal-arrow"><ArrowUpRight size={22} aria-hidden="true" /></span>
      </div>
      <ImageCredit image={image} />
    </article>
  );
}

function AccountPath({ path }) {
  const { role, accent, image, identity, features, action, Icon } = path;
  return (
    <article onPointerMove={magneticCard} className="landing-account" data-destination={accent}>
      <figure className="landing-account-media">
        <div className="landing-account-image">
          <img src={image.src} alt="" width={image.width} height={image.height} loading="lazy" decoding="async" />
        </div>
        <figcaption>{image.title} · {image.kind} · <ImageCredit image={image} /></figcaption>
      </figure>
      <div className="landing-account-copy">
        <Icon aria-hidden="true" size={25} />
        <h3>{roles[role].label}</h3>
        <p className="landing-account-identity">{identity}</p>
        <ul>{features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
        <RoleDetails role={role} description={identity}><ul>{features.map(feature => <li key={feature}>{feature}</li>)}</ul>
          <Button to={`/register?role=${role}`}>{action}</Button></RoleDetails>
      </div>
    </article>
  );
}

export default function Landing() {
  const dark = useDarkTheme();
  const scene = dark ? imagery.jupiter : imagery.sun;
  const { hash, key } = useLocation();
  const page = useRef(null);
  useSectionReveal(page);
  useEffect(() => {
    if (!hash) return;
    const heading = document.getElementById(`${hash.slice(1)}-title`);
    if (!heading) return;
    scrollSection(heading);
  }, [hash, key]);

  return (
    <div className="landing" ref={page}>
      <HeroSection eyebrow="NASA Visual Intelligence Platform"
        title={<>Beyond observation.<br /><span>Into discovery.</span></>}
        description="NVIP connects astronomical observations, Earth imagery, scientific research, and artificial intelligence in one place to explore."
        media={
          <>
            <AmbientSky scene="landing" />
            <div className="landing-hero-media">
              {['jupiter', 'sun'].map(body => {
                const image = imagery[body];
                return <div key={body} className={`orbit-slide orbit-slide--${body}`} aria-hidden={image !== scene}>
                  <img className={`hero-${body}`} src={image.src} alt={image.alt}
                    width={image.width} height={image.height} fetchPriority={image === scene ? 'high' : 'low'} />
                </div>;
              })}
            </div>
          </>
        }
        footer={
          <div className="frame landing-hero-footer">
            <div className="landing-hero-tools">
              <Link to="/#overview" className="landing-scroll">
                <ArrowDown size={17} aria-hidden="true" /> Scroll to explore
              </Link>
            </div>
            <div className="landing-hero-credit">
              <p>{scene.title} · {scene.kind}</p>
              <ImageCredit image={scene} />
            </div>
          </div>
        }>
        <Button to="/#accounts">Begin your journey</Button>
        <Button to="/#overview" variant="tertiary">Discover NVIP <ArrowRight size={17} aria-hidden="true" /></Button>
      </HeroSection>

      <section id="overview" className="frame landing-section landing-intro" aria-labelledby="overview-title" data-reveal>
        <div>
          <p className="landing-label">The platform</p>
          <SectionHeading id="overview-title" title="The universe is more than what we see." tabIndex={-1} />
          <p>Follow a planet’s shadow, track changes on Earth, and see how scientists turn observations into evidence. NVIP brings the tools and sources together so you can explore the questions that interest you.</p>
        </div>
        <ol className="landing-progression" aria-label="From observation to discovery">
          {progression.map(({ name, detail, Icon }) => (
            <li key={name}>
              <span><Icon size={22} strokeWidth={1.5} aria-hidden="true" /></span>
              <div><strong>{name}</strong><p>{detail}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <p className="compare-entry"><Link to="/earth/change-detection">Compare images</Link> to see where vegetation or water changed between two dates.</p>
      <section id="destinations" className="frame landing-section landing-destinations" aria-labelledby="destinations-title" data-reveal>
        <p className="landing-label">Scientific destinations</p>
        <SectionHeading id="destinations-title" title="Four destinations. Infinite curiosity." tabIndex={-1} />
        <div className="landing-portals">
          {destinations.map((destination) => <DestinationPortal key={destination.key} destination={destination} />)}
        </div>
      </section>


      <section id="accounts" className="frame landing-section landing-accounts" aria-labelledby="accounts-title" data-reveal>
        <SectionHeading id="accounts-title" title="Find your place in the universe."
          description="Two paths. One universe of discovery." tabIndex={-1} />
        <p className="landing-account-note">Explore the planned account experiences. Registration will open when account services are connected.</p>
        <div className="landing-account-grid">
          {accountPaths.map((path) => <AccountPath key={path.role} path={path} />)}
        </div>
        <p className="landing-existing">Already have an account? <Link to="/login">Sign in</Link></p>
      </section>
    </div>
  );
}
