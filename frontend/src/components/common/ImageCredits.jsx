import { Info } from 'lucide-react';
import ReferenceLink from './ReferenceLink.jsx';

export default function ImageCredits({ images, label = images[0].title, children }) {
  const description = `Image information and credits for ${label}`;
  return (
    <details className="image-information">
      <summary aria-label={description} title={description}>
        <Info size={18} aria-hidden="true" />
        <span className="image-information-tooltip" aria-hidden="true">Image information and credits</span>
      </summary>
      <ul className="image-information-panel">
        {images.map(({ title, kind, source, credit }) => (
          <li key={source}>
            <strong>{title}</strong>{kind && <span>{kind}</span>}
            <ReferenceLink href={source}>{credit}</ReferenceLink>
          </li>
        ))}
        {children}
      </ul>
    </details>
  );
}
