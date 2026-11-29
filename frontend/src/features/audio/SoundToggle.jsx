import { Volume2, VolumeX } from 'lucide-react';
import { useAudio } from './context.js';

export default function SoundToggle() {
  const { preferences, status, update } = useAudio();
  const { enabled } = preferences;
  const Icon = enabled ? Volume2 : VolumeX;
  const title = !enabled ? 'Enable NVIP sound' : status === 'waiting' && preferences.effects
    ? 'Mute NVIP sound. Effects await navigation, opening the workspace menu, or a preview.' : 'Mute NVIP sound';
  return (
    <button className="sound-toggle" type="button" aria-label="NVIP sound" aria-pressed={enabled} title={title}
      onClick={() => update({ enabled: !enabled })}>
      <Icon size={19} aria-hidden="true" />
    </button>
  );
}
