export default function HeroSection({ title, eyebrow, description, landing = false, children }) {
  return (
    <section className={`hero ${landing ? 'hero--landing' : ''}`}>
      {landing && <div className="hero-art" aria-hidden="true"><span /></div>}
      <div className="hero-content">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        <p className="hero-description">{description}</p>
        {children && <div className="actions">{children}</div>}
      </div>
    </section>
  );
}
