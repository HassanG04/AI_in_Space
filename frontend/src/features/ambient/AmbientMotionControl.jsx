import { Pause, Play } from 'lucide-react';
import { useAccessibility } from '../accessibility/context.js';
import './ambient.css';

export default function AmbientMotionControl() {
  const { ambientMotion, setAmbientMotion } = useAccessibility();
  const Icon = ambientMotion ? Pause : Play;
  return (
    <button type="button" className="ambient-motion-control" onClick={() => setAmbientMotion(!ambientMotion)}>
      <Icon size={15} aria-hidden="true" />
      {ambientMotion ? 'Pause visual motion' : 'Resume visual motion'}
    </button>
  );
}
